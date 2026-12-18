from fastapi import APIRouter, Depends, HTTPException, Response

from ..auth import check_password, clear_session, is_owner, set_session
from ..schemas import LoginRequest

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.get("/me")
def me(owner: bool = Depends(is_owner)):
    return {"authenticated": owner}


@router.post("/login")
def login(data: LoginRequest, response: Response):
    if not check_password(data.password):
        raise HTTPException(status_code=401, detail="密码错误")
    set_session(response)
    return {"authenticated": True}


@router.post("/logout")
def logout(response: Response):
    clear_session(response)
    return {"authenticated": False}
