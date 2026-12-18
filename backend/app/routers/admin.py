from typing import List, Tuple

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select

from ..auth import require_owner
from ..db import get_session
from ..models import Node, new_share_token, utcnow
from ..schemas import NodeCreate, NodeUpdate, iso
from ..visibility import ById, effective, index, is_within, source

router = APIRouter(
    prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_owner)]
)


def load(session: Session) -> Tuple[List[Node], ById]:
    nodes = list(session.exec(select(Node)).all())
    return nodes, index(nodes)


def get_or_404(session: Session, node_id: int) -> Node:
    node = session.get(Node, node_id)
    if not node:
        raise HTTPException(status_code=404, detail="不存在")
    return node


def tree_item(node: Node, by_id: ById) -> dict:
    return {
        "id": node.id,
        "parent_id": node.parent_id,
        "type": node.type,
        "title": node.title,
        "visibility": node.visibility,
        "effective": effective(node, by_id),
        "updated_at": iso(node.updated_at),
    }


def detail(node: Node, by_id: ById) -> dict:
    src = source(node, by_id)
    return {
        **tree_item(node, by_id),
        "content": node.content,
        "share_token": node.share_token,
        "created_at": iso(node.created_at),
        "inherited_from": None if src.id == node.id else {"id": src.id, "title": src.title},
    }


def check_container(parent: Node | None) -> Node:
    if parent is None or parent.type == "note":
        raise HTTPException(status_code=400, detail="只能放在模块或文件夹中")
    return parent


@router.get("/tree")
def get_tree(session: Session = Depends(get_session)):
    nodes, by_id = load(session)
    return [tree_item(n, by_id) for n in nodes]


@router.get("/nodes/{node_id}")
def get_node(node_id: int, session: Session = Depends(get_session)):
    _, by_id = load(session)
    if node_id not in by_id:
        raise HTTPException(status_code=404, detail="不存在")
    return detail(by_id[node_id], by_id)


@router.post("/nodes", status_code=201)
def create_node(data: NodeCreate, session: Session = Depends(get_session)):
    if data.type == "module":
        if data.parent_id is not None:
            raise HTTPException(status_code=400, detail="模块只能位于顶层")
        node = Node(type="module", title=data.title.strip(), visibility="private")
    else:
        check_container(session.get(Node, data.parent_id) if data.parent_id else None)
        node = Node(parent_id=data.parent_id, type=data.type, title=data.title.strip())
    session.add(node)
    session.commit()
    session.refresh(node)
    _, by_id = load(session)
    return detail(by_id[node.id], by_id)


@router.patch("/nodes/{node_id}")
def update_node(node_id: int, data: NodeUpdate, session: Session = Depends(get_session)):
    _, by_id = load(session)
    node = by_id.get(node_id) or get_or_404(session, node_id)
    fields = data.model_fields_set

    if "title" in fields and data.title:
        node.title = data.title.strip()
    if "content" in fields and data.content is not None:
        if node.type != "note":
            raise HTTPException(status_code=400, detail="只有笔记可以编辑内容")
        node.content = data.content
    if "visibility" in fields and data.visibility:
        if node.type == "module" and data.visibility == "inherit":
            raise HTTPException(status_code=400, detail="模块不能继承可见度")
        node.visibility = data.visibility
    if "parent_id" in fields and data.parent_id != node.parent_id:
        if node.type == "module":
            raise HTTPException(status_code=400, detail="模块不能移动")
        parent = check_container(by_id.get(data.parent_id) if data.parent_id else None)
        if is_within(parent, node.id, by_id):
            raise HTTPException(status_code=400, detail="不能移动到自身内部")
        node.parent_id = parent.id

    node.updated_at = utcnow()
    session.add(node)
    session.commit()
    _, by_id = load(session)
    return detail(by_id[node.id], by_id)


@router.delete("/nodes/{node_id}", status_code=204)
def delete_node(node_id: int, session: Session = Depends(get_session)):
    nodes, by_id = load(session)
    node = by_id.get(node_id) or get_or_404(session, node_id)
    for n in nodes:
        if is_within(n, node.id, by_id):
            session.delete(n)
    session.commit()


@router.post("/nodes/{node_id}/share/reset")
def reset_share(node_id: int, session: Session = Depends(get_session)):
    node = get_or_404(session, node_id)
    node.share_token = new_share_token()
    session.add(node)
    session.commit()
    _, by_id = load(session)
    return detail(by_id[node.id], by_id)
