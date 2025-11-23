from youtube_transcript_api import YouTubeTranscriptApi
from langchain_google_genai import ChatGoogleGenerativeAI
import os
from dotenv import load_dotenv

load_dotenv()

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

video_id = "_XMwQ5X3llA"

# ---- FETCH TRANSCRIPT ----
transcript = YouTubeTranscriptApi().fetch(video_id, languages=['en', 'hi'])

# FIX: .text instead of ["text"]
transcript_text = " ".join([item.text for item in transcript])

print("\n--- ORIGINAL TRANSCRIPT (first 500 chars) ---")
print(transcript_text[:500], "...")

# ---- GOOGLE GEMINI TRANSLATION ----
model = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",          # FIXED MODEL
    google_api_key=GOOGLE_API_KEY,
)

prompt = f"""
Translate the following Hindi-English mixed transcript into full English.
Keep the meaning accurate and natural.

Transcript:
{transcript_text}
"""

translation = model.invoke(prompt)

print("\n--- TRANSLATED TO ENGLISH ---")
print(translation.content)
