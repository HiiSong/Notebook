from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from ..db import get_session
from ..models import Node
from ..visibility import index, public_ids, share_ids, visible_detail, visible_tree

router = APIRouter(prefix="/api", tags=["public"])


def load(session: Session):
    nodes = list(session.exec(select(Node)).all())
    return nodes, index(nodes)


@router.get("/public/tree")
def public_tree(session: Session = Depends(get_session)):
    nodes, by_id = load(session)
    return visible_tree(nodes, public_ids(nodes, by_id), by_id)


@router.get("/public/nodes/{node_id}")
def public_node(node_id: int, session: Session = Depends(get_session)):
    nodes, by_id = load(session)
    visible = public_ids(nodes, by_id)
    if node_id not in visible:
        raise HTTPException(status_code=404, detail="内容不存在或不可见")
    return visible_detail(by_id[node_id], visible, by_id)


def shared(token: str, session: Session):
    nodes, by_id = load(session)
    root = next((n for n in nodes if n.share_token == token), None)
    visible = share_ids(root, nodes, by_id) if root else set()
    if not visible:
        raise HTTPException(status_code=404, detail="链接无效或已失效")
    return root, nodes, by_id, visible


@router.get("/share/{token}")
def share_tree(token: str, session: Session = Depends(get_session)):
    root, nodes, by_id, visible = shared(token, session)
    return {
        "root_id": root.id,
        "root_title": root.title,
        "tree": visible_tree(nodes, visible, by_id),
    }


@router.get("/share/{token}/nodes/{node_id}")
def share_node(token: str, node_id: int, session: Session = Depends(get_session)):
    _, _, by_id, visible = shared(token, session)
    if node_id not in visible:
        raise HTTPException(status_code=404, detail="内容不存在或不可见")
    return visible_detail(by_id[node_id], visible, by_id)
