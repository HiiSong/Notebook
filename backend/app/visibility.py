"""All visibility rules live here.

- A node's effective visibility comes from the nearest node (itself or an
  ancestor) whose setting is not "inherit". Modules never inherit.
- Visitors see "public" nodes in lists; "unlisted" nodes only through the
  share link of that node or of an ancestor; "private" nodes never.
"""

from typing import Dict, Iterable, Iterator, List, Optional, Set

from .models import Node
from .schemas import iso

ById = Dict[int, Node]


def index(nodes: Iterable[Node]) -> ById:
    return {n.id: n for n in nodes}


def ancestors(node: Node, by_id: ById) -> Iterator[Node]:
    cur = node
    while cur.parent_id is not None:
        cur = by_id[cur.parent_id]
        yield cur


def is_within(node: Node, root_id: int, by_id: ById) -> bool:
    return node.id == root_id or any(a.id == root_id for a in ancestors(node, by_id))


def source(node: Node, by_id: ById) -> Node:
    """The node whose explicit setting applies to `node`."""
    cur = node
    while cur.visibility == "inherit" and cur.parent_id is not None:
        cur = by_id[cur.parent_id]
    return cur


def effective(node: Node, by_id: ById) -> str:
    v = source(node, by_id).visibility
    return "private" if v == "inherit" else v


def public_ids(nodes: List[Node], by_id: ById) -> Set[int]:
    ids = {n.id for n in nodes if effective(n, by_id) == "public"}
    # A module containing public items is shown as a container (title only).
    for n in nodes:
        if n.id in ids:
            for a in ancestors(n, by_id):
                if a.type == "module":
                    ids.add(a.id)
    return ids


def share_ids(root: Node, nodes: List[Node], by_id: ById) -> Set[int]:
    if effective(root, by_id) == "private":
        return set()
    return {
        n.id
        for n in nodes
        if is_within(n, root.id, by_id) and effective(n, by_id) != "private"
    }


def visible_parent(node: Node, visible: Set[int], by_id: ById) -> Optional[int]:
    """Nearest visible ancestor, so items in hidden folders are lifted up."""
    for a in ancestors(node, by_id):
        if a.id in visible:
            return a.id
    return None


def visible_tree(nodes: List[Node], visible: Set[int], by_id: ById) -> List[dict]:
    return [
        {
            "id": n.id,
            "parent_id": visible_parent(n, visible, by_id),
            "type": n.type,
            "title": n.title,
            "updated_at": iso(n.updated_at),
        }
        for n in nodes
        if n.id in visible
    ]


def visible_detail(node: Node, visible: Set[int], by_id: ById) -> dict:
    breadcrumb = [
        {"id": a.id, "title": a.title}
        for a in ancestors(node, by_id)
        if a.id in visible
    ]
    breadcrumb.reverse()
    return {
        "id": node.id,
        "type": node.type,
        "title": node.title,
        "content": node.content if node.type == "note" else "",
        "created_at": iso(node.created_at),
        "updated_at": iso(node.updated_at),
        "breadcrumb": breadcrumb,
    }
