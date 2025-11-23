# syntax=docker/dockerfile:1
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
  PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends build-essential curl && rm -rf /var/lib/apt/lists/*

# Copy dependency descriptors first
COPY pyproject.toml ./

# Install dependencies directly (avoid uv sync complexity in container)
RUN pip install --no-cache-dir --upgrade pip \
  && pip install --no-cache-dir fastapi uvicorn langchain langchain-community langchain-text-splitters langchain-google-genai langchain-openai openai pytube youtube-transcript-api python-dotenv langchain-postgres psycopg[binary] python-multipart aiofiles pypdf

# Copy application source
COPY . .

EXPOSE 8000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
