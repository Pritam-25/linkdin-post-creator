## Setup

1. Create a virtual environment (if not already):
```
python -m venv .venv
```
Activate it (PowerShell):
```
./.venv/Scripts/Activate.ps1
```

2. Install dependencies with uv (recommended) or pip:
```
uv sync
# or
pip install -e .
```

3. Create a `.env` file in the project root with your API keys (Gemini required, OpenAI optional fallback):
```
GOOGLE_API_KEY=your_gemini_key_here
# Optional: override default model (defaults to gemini-1.5-flash)
GEMINI_MODEL=gemini-1.5-flash

# Optional OpenAI fallback
OPENAI_API_KEY=your_openai_key_here
```

Get a Gemini key: https://aistudio.google.com
Get an OpenAI key: https://platform.openai.com

## Running the transcript script

Edit `youtube.py` and replace `YOUR_VIDEO_URL` with the target YouTube URL.

Run:
```
python youtube.py
```

If the transcript language isn't English it auto-translates. If no transcript exists it requests a summary. Gemini is used first; on quota (429) exhaustion it retries with exponential backoff then falls back to OpenAI (`gpt-4o-mini`) if an OpenAI key is provided.

## Troubleshooting

- Error: `GOOGLE_API_KEY not set` -> Ensure `.env` exists and key name matches exactly.
- If rate-limited or quota exhausted: lower model (keep `gemini-1.5-flash`), wait for reset, or supply `OPENAI_API_KEY` for automatic fallback.
- For non-public videos you may not get a transcript; the fallback summary will be used.

