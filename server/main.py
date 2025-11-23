import os
import uuid
from tempfile import NamedTemporaryFile
from typing import Optional

from fastapi import FastAPI, Form, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document
from langchain_postgres import PGVector
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from psycopg import connect as pg_connect

COLLECTION_NAME = os.getenv("COLLECTION_NAME", "linkedin_docs")
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://langchain:langchain@localhost:6024/langchain",
)
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

embeddings = GoogleGenerativeAIEmbeddings(
    model=os.getenv("EMBEDDING_MODEL", "models/text-embedding-004"),
    google_api_key=GOOGLE_API_KEY,
)

vector_store = PGVector(
    embeddings=embeddings,
    collection_name=COLLECTION_NAME,
    connection=DATABASE_URL,
    use_jsonb=True,
)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],  # set explicit origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/healthz")
def healthz():
    return {"status": "ok"}


@app.get("/")
def home():
    return {"message": "Vector API online"}


@app.post("/upload-pdf")
async def upload_pdf(
    inputType: str = Form(...),
    tone: str = Form(...),
    length: str = Form(...),
    instruction: Optional[str] = Form(None),
    file: UploadFile = File(...),
):
    try:
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=400, detail="Only PDF files are allowed")

        with NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
            temp_path = tmp.name
            content = await file.read()
            tmp.write(content)

        loader = PyPDFLoader(temp_path)
        pages = loader.load()
        splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        docs = []
        for page_index, page_doc in enumerate(pages):
            chunks = splitter.split_text(page_doc.page_content)
            for chunk_idx, chunk in enumerate(chunks):
                metadata = {
                    "source_filename": file.filename,
                    "page": page_index + 1,
                    "chunk_index": chunk_idx,
                    "inputType": inputType,
                    "tone": tone,
                    "length": length,
                    "instruction": instruction or "",
                }
                docs.append(Document(page_content=chunk, metadata=metadata))
        added_ids = vector_store.add_documents(docs)
        return {
            "status": "success",
            "chunks": len(docs),
            "ids": added_ids,
            "filename": file.filename,
            "preview": [docs[0].page_content[:200]] if docs else [],
        }
    except HTTPException:
        raise
    except Exception as e:
        return {"status": "error", "detail": str(e)}
    finally:
        try:
            os.remove(temp_path)  # type: ignore[name-defined]
        except Exception:
            pass


@app.get("/search")
def search(query: str = Query(..., min_length=2), k: int = Query(3, ge=1, le=20)):
    results = vector_store.similarity_search_with_score(query, k=k)
    payload = []
    for doc, score in results:
        payload.append(
            {
                "score": score,
                "metadata": doc.metadata,
                "content": doc.page_content,
            }
        )
    return {"query": query, "results": payload}


@app.get("/stats")
def stats(limit: int = Query(3, ge=1, le=20)):
    """Return total vector rows and sample metadata."""
    # PGVector default table naming pattern includes collection_name; we introspect via information_schema.
    # Use direct psycopg connection for efficiency.
    try:
        conn = pg_connect(
            DATABASE_URL.replace("+psycopg", "")
        )  # psycopg accepts postgresql://
        cur = conn.cursor()
        # Find table for collection
        cur.execute(
            """
            SELECT tablename FROM pg_catalog.pg_tables
            WHERE tablename ILIKE %s || '%%'
            ORDER BY tablename ASC
            """,
            (COLLECTION_NAME,),
        )
        rows = cur.fetchall()
        if not rows:
            return {
                "collection": COLLECTION_NAME,
                "table": None,
                "count": 0,
                "samples": [],
            }
        table_name = rows[0][0]
        cur.execute(f"SELECT COUNT(*) FROM {table_name}")
        total = cur.fetchone()[0]
        cur.execute(
            f"SELECT id, metadata, LEFT(content, 120) FROM {table_name} LIMIT %s",
            (limit,),
        )
        samples = []
        for r in cur.fetchall():
            samples.append({"id": r[0], "metadata": r[1], "content_preview": r[2]})
        cur.close()
        conn.close()
        return {
            "collection": COLLECTION_NAME,
            "table": table_name,
            "count": total,
            "samples": samples,
        }
    except Exception as e:
        return {"error": str(e)}
