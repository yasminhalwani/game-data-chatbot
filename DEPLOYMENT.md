# Deploying to Vercel

This project deploys to Vercel with both **Next.js** and a **Python serverless function** (NumPy stats).

## Quick deploy

1. **Connect your repo** at [vercel.com/new](https://vercel.com/new)
2. **Add environment variables** in Project Settings → Environment Variables:
   - `OPENROUTER_API_KEY` — Your OpenRouter API key
   - `STATS_SERVICE_URL` — Optional. On Vercel it auto-detects to `https://<your-domain>/api/stats`
3. **Deploy** — Vercel builds Next.js and the Python function automatically.

## What gets deployed

| Component | Technology | Route |
|-----------|------------|-------|
| Dashboard + Chat UI | Next.js | `/` |
| Chat API (AI + charts) | Next.js API Route | `/api/chat` |
| Stats API (NumPy) | Python Serverless | `/api/stats` |

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENROUTER_API_KEY` | Yes | OpenRouter API key for the chatbot |
| `STATS_SERVICE_URL` | No (on Vercel) | Stats service URL. Auto-set on Vercel to `/api/stats` on your domain. For local dev, use `http://localhost:8000` with `python-stats` running. |

## Local development

- **Next.js**: `npm run dev`
- **Stats (optional)**: `cd python-stats && uvicorn main:app --port 8000`
  - Set `STATS_SERVICE_URL=http://localhost:8000` in `.env.local`

## Python dependencies

The `api/` folder contains the Vercel Python function:
- `api/stats.py` — Stats logic (NumPy)
- `api/requirements.txt` — numpy

The `python-stats/` folder is for **local development only**. On Vercel, the Python function in `api/` is used.
