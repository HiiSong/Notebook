from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

from .db import engine, init_db
from .models import Node
from .routers import admin, auth, public, transcribe

DEFAULT_MODULES = [
    ("日记", "private"),
    ("心得", "private"),
    ("规划", "private"),
    ("技术博客", "public"),
]

WELCOME = """# 你好，笔记本

这是一篇示例笔记。左侧的每个**模块**下都可以新建文件夹和笔记。

可见度分三级：

- **私密**：只有你自己能看到
- **仅链接**：拿到分享链接的人可以看
- **公开**：所有人可见

文件夹和笔记默认**继承**上一级的可见度，也可以单独设置。

```python
print("Hello, notebook!")
```
"""


def seed() -> None:
    with Session(engine) as session:
        if session.exec(select(Node)).first():
            return
        modules = [Node(type="module", title=t, visibility=v) for t, v in DEFAULT_MODULES]
        session.add_all(modules)
        session.commit()
        blog = modules[-1]
        session.add(Node(parent_id=blog.id, type="note", title="欢迎使用笔记本", content=WELCOME))
        session.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    seed()
    yield


app = FastAPI(title="Notebook", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(public.router)
app.include_router(transcribe.router)
