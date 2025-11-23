import os
import time
import uuid
from pathlib import Path
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_postgres import PGVector
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document

QUEUE_DIR = Path(os.getenv("QUEUE_DIR", "/app/jobs"))
QUEUE_DIR.mkdir(parents=True, exist_ok=True)
COLLECTION_NAME = os.getenv("COLLECTION_NAME", "linkedin_docs")
DATABASE_URL = os.getenv(
    "DATABASE_URL", "postgresql+psycopg://langchain:langchain@localhost:6024/langchain"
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

SLEEP = int(os.getenv("WORKER_SLEEP", "5"))

print("Worker started. Watching", QUEUE_DIR)

splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)

while True:
    for pdf in QUEUE_DIR.glob("*.pdf"):
        job_id = pdf.stem
        print(f"[worker] Processing {pdf.name}")
        try:
            loader = PyPDFLoader(str(pdf))
            pages = loader.load()
            docs = []
            for page_index, page_doc in enumerate(pages):
                chunks = splitter.split_text(page_doc.page_content)
                for chunk_idx, chunk in enumerate(chunks):
                    metadata = {
                        "source_filename": pdf.name,
                        "page": page_index + 1,
                        "chunk_index": chunk_idx,
                        "job_id": job_id,
                    }
                    docs.append(Document(page_content=chunk, metadata=metadata))
            vector_store.add_documents(docs)
            pdf.rename(pdf.with_suffix(".done"))
            print(f"[worker] Completed {pdf.name}, {len(docs)} chunks saved.")
        except Exception as e:
            print("[worker] Error processing", pdf.name, e)
            pdf.rename(pdf.with_suffix(".error"))
    time.sleep(SLEEP)
