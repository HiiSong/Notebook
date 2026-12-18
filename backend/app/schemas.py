from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, Field

NodeType = Literal["module", "folder", "note"]
Visibility = Literal["inherit", "private", "unlisted", "public"]


class NodeCreate(BaseModel):
    parent_id: Optional[int] = None
    type: NodeType
    title: str = Field(min_length=1, max_length=200)


class NodeUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    content: Optional[str] = None
    visibility: Optional[Visibility] = None
    parent_id: Optional[int] = None


class LoginRequest(BaseModel):
    password: str


def iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()
