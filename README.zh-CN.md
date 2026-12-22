# 笔记本

[English](README.md) | 简体中文

一个简单的个人笔记本网页应用，用来写日记、心得、规划和技术博客。内容按"模块 → 文件夹 → 笔记"组织，每个文件夹和笔记都可以单独设置谁能看到。

## 功能

- **模块化**：默认有日记、心得、规划、技术博客四个模块，也可以新建模块。模块下可以无限层级地建文件夹和笔记，拖拽可以移动。
- **Markdown 编辑**：左边写、右边实时预览，输入后自动保存。在日记模块里新建笔记时，默认用当天日期做标题。
- **思维导图**：在笔记里用 ```` ```markmap ```` 代码块写一段 Markdown 大纲（标题或列表），预览和公开页里这一段会显示成思维导图，其余内容照常显示。点工具栏最右边的导图按钮可以一键插入模板；先选中一段大纲再点，会直接把它转成导图。
- **语音输入**：点写作区右下角的麦克风开始录音，点 ✓ 完成、点 ✕ 取消。完成后录音会通过 OpenAI 转成文字，插入到光标位置（没点过正文时，作为新段落加到末尾）。需要配置 `OPENAI_API_KEY`。
- **可见度**：
  - **私密**：只有登录后的你能看到。
  - **仅链接**：不出现在公开页上，拿到分享链接的人才能看。分享文件夹时，里面继承下来的内容也能通过同一个链接浏览。
  - **公开**：所有人可见，会显示在公开页上。
  - **继承**：文件夹和笔记的默认值，沿用上一级的设置。模块不能选继承。
- **公开页**：访客按模块浏览公开内容。私密文件夹里单独设为公开的笔记会显示在所属模块下，但不会暴露那个私密文件夹。

## 技术栈

- 前端：React 19、Vite、TypeScript、React Router，编辑器用 `@uiw/react-md-editor`
- 后端：FastAPI、SQLModel
- 数据库：SQLite，单个文件
- 语音转写：OpenAI 转写接口，默认模型 `gpt-transcribe`

## 快速开始

### 环境要求

- Python 3.10 及以上
- Node.js 20.19 或 22.12 及以上（Vite 8 的要求）

如果项目里有 `.tools/node/`，`dev.sh` 会自动使用里面的便携版 Node 22，系统里装的 Node 版本就不影响了。

### 第一次安装

```bash
# 后端
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# 前端
cd ../frontend
npm install
```

### 启动

```bash
./dev.sh
```

这会同时启动后端（http://127.0.0.1:8000）和前端（http://localhost:5173）。按 `Ctrl+C` 两个都会停掉。

| 地址 | 说明 |
| --- | --- |
| http://localhost:5173 | 公开页，访客看到的内容 |
| http://localhost:5173/admin | 管理后台，也可以点公开页左下角的"管理"进入 |
| http://localhost:5173/s/<token> | 仅链接内容的分享地址，在后台复制 |

后台默认密码是 `admin`，正式使用前请换成自己的密码（见下面的配置）。

## 配置

所有设置都通过环境变量传入：

| 环境变量 | 默认值 | 说明 |
| --- | --- | --- |
| `NOTEBOOK_PASSWORD` | `admin` | 后台登录密码 |
| `NOTEBOOK_SECRET` | 自动生成并保存在 `backend/data/.secret` | 登录 cookie 的签名密钥，修改后已登录的会话都会失效 |
| `OPENAI_API_KEY` | 无 | 语音输入需要。不配置时其他功能照常使用，点语音输入会提示未配置 |
| `NOTEBOOK_TRANSCRIBE_MODEL` | `gpt-transcribe` | 语音转写用的 OpenAI 模型 |

推荐的做法是把它们写进 `backend/.env`，后端启动时会自动读取（用 `python-dotenv`，所以不管是用 `./dev.sh` 还是直接运行 `uvicorn` 都有效）。这个文件已经加进 `.gitignore`，不会被提交：

```bash
cp backend/.env.example backend/.env
# 然后编辑 backend/.env，填上 OPENAI_API_KEY
```

修改 `backend/.env` 后，需要重启 `./dev.sh` 才会生效。临时设置也可以直接写在命令前面，命令行里设置的值优先于 `backend/.env`：

```bash
NOTEBOOK_PASSWORD=你的密码 ./dev.sh
```

## 数据与备份

所有笔记都保存在 `backend/data/notebook.db`。第一次启动时会自动建库，并创建四个默认模块和一篇示例笔记。

备份时复制整个 `backend/data/` 目录即可。删掉 `notebook.db` 再重启，就会恢复成初始状态。

## 项目结构

```
notebook/
├── dev.sh                      # 一键启动前后端
├── backend/
│   ├── requirements.txt
│   ├── .env.example            # 本地配置模板，复制成 .env 使用（.env 不进 git）
│   ├── data/                   # SQLite 数据库和签名密钥（不进 git）
│   └── app/
│       ├── main.py             # FastAPI 入口、CORS、初始数据
│       ├── db.py               # 数据库连接
│       ├── models.py           # Node 模型（模块、文件夹、笔记共用）
│       ├── schemas.py          # 请求和响应结构
│       ├── auth.py             # 单用户密码登录，签名 cookie
│       ├── visibility.py       # 所有可见度规则都在这里
│       └── routers/
│           ├── auth.py         # /api/auth/*：登录、退出、登录状态
│           ├── admin.py        # /api/admin/*，需要登录
│           ├── transcribe.py   # /api/admin/transcribe：语音转文字
│           └── public.py       # /api/public/* 和 /api/share/*
└── frontend/
    ├── vite.config.ts          # 开发时把 /api 代理到后端
    └── src/
        ├── App.tsx             # 路由
        ├── api.ts              # 接口封装
        ├── tree.ts             # 目录树相关的工具函数
        ├── components/         # 目录树、Markdown 渲染、可见度选择器、语音输入按钮等
        └── pages/
            ├── Reader.tsx      # 公开页和分享页共用的只读视图
            └── admin/          # 登录页、后台布局、编辑页
```

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/auth/me` | 当前是否已登录 |
| `POST` | `/api/auth/login` | 登录 |
| `POST` | `/api/auth/logout` | 退出 |
| `GET` | `/api/admin/tree` | 完整目录树 |
| `GET` | `/api/admin/nodes/{id}` | 单个节点详情 |
| `POST` | `/api/admin/nodes` | 新建模块、文件夹或笔记 |
| `PATCH` | `/api/admin/nodes/{id}` | 修改标题、内容、可见度或父节点 |
| `DELETE` | `/api/admin/nodes/{id}` | 删除节点及其所有子项 |
| `POST` | `/api/admin/nodes/{id}/share/reset` | 重置分享链接 |
| `POST` | `/api/admin/transcribe` | 上传录音（表单字段 `file`），返回转写的文字 |
| `GET` | `/api/public/tree` | 访客可见的目录树 |
| `GET` | `/api/public/nodes/{id}` | 访客查看单个节点 |
| `GET` | `/api/share/{token}` | 通过分享链接获取目录树 |
| `GET` | `/api/share/{token}/nodes/{id}` | 通过分享链接查看单个节点 |

`/api/admin/*` 都需要登录。

## 集成到个人主页

公开部分是独立的：`pages/Reader.tsx` 加上 `/api/public/*` 接口。集成时可以只把这部分搬进主页，后台继续单独运行。

如果主页的域名或端口和 `localhost:5173` 不同，需要在 `backend/app/main.py` 的 CORS 配置里加上新的地址。
