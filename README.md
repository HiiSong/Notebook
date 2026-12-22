# Notebook

English | [简体中文](README.zh-CN.md)

A simple personal notebook web app for journals, reflections, plans and tech blog posts. Content is organized as modules, folders and notes, and you can decide who sees each folder and each note.

## Features

- **Modules**: Four modules come by default: Journal (日记), Reflections (心得), Plans (规划) and Tech Blog (技术博客). You can add more. Each module holds folders and notes nested to any depth, and you can drag items to move them.
- **Markdown editing**: Write on the left with a live preview on the right; changes are saved automatically. New notes in the Journal module are titled with today's date.
- **Mind maps**: Write a Markdown outline (headings or lists) inside a ```` ```markmap ```` code block, and that part renders as a mind map in the preview and on public pages; the rest of the note renders as usual. The mind map button at the right end of the toolbar inserts a template, or turns the selected outline into a mind map.
- **Voice input**: Click the microphone in the bottom-right corner of the writing pane to record, then ✓ to finish or ✕ to cancel. The recording is transcribed by OpenAI and inserted at the cursor, or appended as a new paragraph if you haven't clicked into the note yet. Requires `OPENAI_API_KEY`.
- **Visibility**:
  - **Private**: Only you can see it, after logging in.
  - **Link only**: Hidden from the public pages; anyone with the share link can view it. Sharing a folder also shares the items inside it that inherit its setting.
  - **Public**: Visible to everyone and listed on the public pages.
  - **Inherit**: The default for folders and notes; uses the parent's setting. Modules can't inherit.
- **Public pages**: Visitors browse public content by module. A public note inside a private folder appears under its module without revealing the private folder.

## Tech stack

- Frontend: React 19, Vite, TypeScript, React Router, with `@uiw/react-md-editor` as the editor
- Backend: FastAPI, SQLModel
- Database: SQLite, a single file
- Speech-to-text: OpenAI transcription API, `gpt-transcribe` by default

## Getting started

### Requirements

- Python 3.10 or later
- Node.js 20.19+ or 22.12+ (required by Vite 8)

If the project contains `.tools/node/`, `dev.sh` uses that portable Node 22 automatically, so your system Node version doesn't matter.

### First-time setup

```bash
# Backend
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# Frontend
cd ../frontend
npm install
```

### Run

```bash
./dev.sh
```

This starts the backend (http://127.0.0.1:8000) and the frontend (http://localhost:5173). Press `Ctrl+C` to stop both.

| URL | Description |
| --- | --- |
| http://localhost:5173 | Public pages, what visitors see |
| http://localhost:5173/admin | Admin area; you can also click "管理" (Manage) at the bottom left of the public pages |
| http://localhost:5173/s/<token> | Share link for link-only content; copy it from the admin area |

The default admin password is `admin`. Change it before real use (see Configuration below).

## Configuration

All settings are read from environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `NOTEBOOK_PASSWORD` | `admin` | Admin login password |
| `NOTEBOOK_SECRET` | Generated and stored in `backend/data/.secret` | Key used to sign the login cookie; changing it logs out existing sessions |
| `OPENAI_API_KEY` | None | Required for voice input. Without it everything else works, and voice input reports that it isn't configured |
| `NOTEBOOK_TRANSCRIBE_MODEL` | `gpt-transcribe` | OpenAI model used for transcription |

The recommended place for them is `backend/.env`, which the backend loads on start (via `python-dotenv`, so it works whether you use `./dev.sh` or run `uvicorn` directly). The file is git-ignored:

```bash
cp backend/.env.example backend/.env
# then edit backend/.env and fill in OPENAI_API_KEY
```

Restart `./dev.sh` after editing `backend/.env`. For a one-off setting, you can also prefix the command; values set this way take precedence over `backend/.env`:

```bash
NOTEBOOK_PASSWORD=your-password ./dev.sh
```

## Data and backups

All notes are stored in `backend/data/notebook.db`. On first start, the database is created with the four default modules and a sample note.

To back up, copy the whole `backend/data/` directory. To reset to the initial state, delete `notebook.db` and restart.

## Project structure

```
notebook/
├── dev.sh                      # Starts backend and frontend together
├── backend/
│   ├── requirements.txt
│   ├── .env.example            # Local settings template; copy to .env (.env is not in git)
│   ├── data/                   # SQLite database and signing key (not in git)
│   └── app/
│       ├── main.py             # FastAPI entry, CORS, seed data
│       ├── db.py               # Database connection
│       ├── models.py           # Node model (shared by modules, folders, notes)
│       ├── schemas.py          # Request and response shapes
│       ├── auth.py             # Single-user password login, signed cookie
│       ├── visibility.py       # All visibility rules live here
│       └── routers/
│           ├── auth.py         # /api/auth/*: login, logout, login status
│           ├── admin.py        # /api/admin/*, login required
│           ├── transcribe.py   # /api/admin/transcribe: speech to text
│           └── public.py       # /api/public/* and /api/share/*
└── frontend/
    ├── vite.config.ts          # Proxies /api to the backend in development
    └── src/
        ├── App.tsx             # Routes
        ├── api.ts              # API client
        ├── tree.ts             # Tree helpers
        ├── components/         # Tree, Markdown renderer, visibility picker, voice input button, etc.
        └── pages/
            ├── Reader.tsx      # Read-only view shared by public and share pages
            └── admin/          # Login, admin layout, editor
```

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/auth/me` | Whether you're logged in |
| `POST` | `/api/auth/login` | Log in |
| `POST` | `/api/auth/logout` | Log out |
| `GET` | `/api/admin/tree` | Full tree |
| `GET` | `/api/admin/nodes/{id}` | Single node details |
| `POST` | `/api/admin/nodes` | Create a module, folder or note |
| `PATCH` | `/api/admin/nodes/{id}` | Update title, content, visibility or parent |
| `DELETE` | `/api/admin/nodes/{id}` | Delete a node and everything under it |
| `POST` | `/api/admin/nodes/{id}/share/reset` | Reset the share link |
| `POST` | `/api/admin/transcribe` | Upload a recording (form field `file`) and get the transcribed text |
| `GET` | `/api/public/tree` | Tree visible to visitors |
| `GET` | `/api/public/nodes/{id}` | A single node, as a visitor |
| `GET` | `/api/share/{token}` | Tree reachable through a share link |
| `GET` | `/api/share/{token}/nodes/{id}` | A single node, through a share link |

All `/api/admin/*` endpoints require login.

## Embedding in a personal site

The public part is self-contained: `pages/Reader.tsx` plus the `/api/public/*` endpoints. You can move just that part into your personal site and keep running the admin area separately.

If your site runs on a different domain or port than `localhost:5173`, add it to the CORS settings in `backend/app/main.py`.
