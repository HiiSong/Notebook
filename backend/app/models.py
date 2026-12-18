import secrets
from datetime import datetime, timezone
from typing import Optional

from sqlmodel import Field, SQLModel


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_share_token() -> str:
    return secrets.token_urlsafe(12)


class Node(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    parent_id: Optional[int] = Field(default=None, foreign_key="node.id", index=True)
    type: str  # "module" | "folder" | "note"
    title: str
    content: str = ""
    visibility: str = "inherit"  # "inherit" | "private" | "unlisted" | "public"
    share_token: str = Field(default_factory=new_share_token, unique=True, index=True)
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)
