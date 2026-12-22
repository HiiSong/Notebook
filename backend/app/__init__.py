from pathlib import Path

from dotenv import load_dotenv

# Runs before any submodule is imported, since auth.py and the transcribe router
# read their settings at import time. Variables already set in the shell win.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")
