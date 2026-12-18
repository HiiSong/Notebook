import hashlib
import hmac
import os
import secrets
import time
from typing import Optional

from fastapi import Cookie, Depends, HTTPException, Response

from .db import DATA_DIR

COOKIE_NAME = "nb_session"
MAX_AGE = 30 * 24 * 3600
PASSWORD = os.environ.get("NOTEBOOK_PASSWORD", "admin")


def _load_secret() -> str:
    env = os.environ.get("NOTEBOOK_SECRET")
    if env:
        return env
    path = DATA_DIR / ".secret"
    if not path.exists():
        path.write_text(secrets.token_hex(32))
    return path.read_text().strip()


SECRET = _load_secret()


def _sign(value: str) -> str:
    return hmac.new(SECRET.encode(), value.encode(), hashlib.sha256).hexdigest()


def check_password(password: str) -> bool:
    return hmac.compare_digest(password.encode(), PASSWORD.encode())


def set_session(response: Response) -> None:
    expires = str(int(time.time()) + MAX_AGE)
    response.set_cookie(
        COOKIE_NAME,
        f"{expires}.{_sign(expires)}",
        max_age=MAX_AGE,
        httponly=True,
        samesite="lax",
    )


def clear_session(response: Response) -> None:
    response.delete_cookie(COOKIE_NAME)


def is_owner(nb_session: Optional[str] = Cookie(default=None)) -> bool:
    if not nb_session or "." not in nb_session:
        return False
    expires, sig = nb_session.split(".", 1)
    if not hmac.compare_digest(sig, _sign(expires)):
        return False
    return expires.isdigit() and int(expires) > time.time()


def require_owner(owner: bool = Depends(is_owner)) -> None:
    if not owner:
        raise HTTPException(status_code=401, detail="请先登录")
