import os

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from openai import OpenAI, OpenAIError

from ..auth import require_owner

router = APIRouter(
    prefix="/api/admin", tags=["transcribe"], dependencies=[Depends(require_owner)]
)

MODEL = os.environ.get("NOTEBOOK_TRANSCRIBE_MODEL", "gpt-transcribe")
MAX_BYTES = 25 * 1024 * 1024  # OpenAI's upload limit for transcription
# Steers output toward simplified Chinese with punctuation; without it, dictation
# often comes back unpunctuated or in traditional characters.
PROMPT = "以下是普通话的句子，使用简体中文和标点符号。"


@router.post("/transcribe")
def transcribe(file: UploadFile = File(...)):
    if not os.environ.get("OPENAI_API_KEY"):
        raise HTTPException(status_code=503, detail="未配置 OPENAI_API_KEY，无法使用语音输入")
    data = file.file.read()
    if not data:
        raise HTTPException(status_code=400, detail="录音为空")
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="录音太长，请分段录制")
    try:
        result = OpenAI().audio.transcriptions.create(
            model=MODEL,
            file=(file.filename or "recording.webm", data, file.content_type or "audio/webm"),
            prompt=PROMPT,
        )
    except OpenAIError as e:
        raise HTTPException(status_code=502, detail=f"转写失败：{e}")
    return {"text": result.text.strip()}
