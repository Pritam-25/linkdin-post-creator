# LinkedIn Post Generator + Vector PDF Ingestion

Services:

- Postgres + pgvector (port 6024)
- FastAPI API (port 4000) with PDF upload -> chunk -> embed (Google embeddings) -> PGVector
- Worker (optional) polling jobs folder for deferred PDF ingestion
- Next.js client (port 3000)

## Quick Start (Docker Compose)

```powershell
# Copy example env and edit
Copy-Item server/.env.example server/.env
# Set GOOGLE_API_KEY inside server/.env

# Start stack
docker compose up --build
```

Upload a PDF via the form (Document tab). Embedding happens synchronously. Search:

```
GET http://localhost:4000/search?query=your+text&k=5
```

## Environment Variables (server)

- DATABASE_URL: postgresql+psycopg://langchain:langchain@db:5432/langchain
- GOOGLE_API_KEY: Google Generative AI key
- EMBEDDING_MODEL: defaults to models/text-embedding-004
- COLLECTION_NAME: vector collection/table name

## Background Worker Flow

Drop a PDF file into `server/jobs/` (mapped to `/app/jobs` in container) and worker will ingest and rename to `.done` or `.error`.

## Switching to Supabase

1. Create a Supabase project and get the connection string.
2. Replace `DATABASE_URL` with `postgresql+psycopg://...` (prepend +psycopg if needed).
3. Remove `db` service from compose or keep for local dev.
4. Ensure `CREATE EXTENSION IF NOT EXISTS vector;` (should already exist).

## Production Notes

- Restrict CORS origins in `main.py`.
- Consider async/background ingestion for large PDFs (use real queue like Redis + RQ/Celery later).
- Add auth & user_id metadata to chunks if multi-tenant.
- Use a multi-stage Dockerfile to slim images.
- Store secrets in platform secret manager (not .env committed).

## Health

```
GET http://localhost:4000/healthz
```

Returns `{ "status": "ok" }`.

## Rebuilding Dependencies

If you change Python deps:

```powershell
docker compose build api worker
```

## Local Dev without Docker

```powershell
# Postgres with pgvector
docker run --name pgvector-container -e POSTGRES_USER=langchain -e POSTGRES_PASSWORD=langchain -e POSTGRES_DB=langchain -p 6024:5432 -d pgvector/pgvector:pg16

# Python env
ython -m venv .venv
./.venv/Scripts/Activate.ps1
pip install -U pip
pip install -e server
pip install langchain-postgres psycopg[binary] python-multipart aiofiles
$env:DATABASE_URL = "postgresql+psycopg://langchain:langchain@localhost:6024/langchain"
$env:GOOGLE_API_KEY = "your_key"
uvicorn server.main:app --reload --port 4000

# Client
cd client
corepack enable
pnpm install
pnpm dev
```

## Search Example

```powershell
Invoke-RestMethod "http://localhost:4000/search?query=security&k=3"
```

## Next Steps

- Implement Redis queue for scaling worker
- Add auth and per-user collections
- Integrate RAG answering endpoint using retrieved chunks

## Docker Build Tips

Large build contexts slow builds and can cause errors. Use `.dockerignore` to exclude unnecessary files.

Added ignores:

- `client/.dockerignore` excludes `node_modules`, `.next`, logs, git metadata.
- `server/.dockerignore` excludes virtual env, caches, jobs, git metadata.

Rebuild after changes:

```powershell
docker compose build --no-cache client api worker
docker compose up
```

Inspect build context size (client):

```powershell
docker build -f client/Dockerfile client --progress=plain
```
