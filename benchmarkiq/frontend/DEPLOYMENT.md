# BenchmarkIQ — Deployment Guide

## Architecture
```
Frontend (Vercel) ←→ Backend (Render) ←→ Database (Neon PostgreSQL)
                                      ←→ Queue (Upstash Redis, optional)
```

---

## Step 1: Set Up Neon Database

1. Go to [neon.tech](https://neon.tech) → Create a new project
2. Copy the **pooled connection string** → this is your `DATABASE_URL`
3. Copy the **direct connection string** → this is your `DIRECT_URL`
4. Keep both safe — you'll need them in Step 2

---

## Step 2: Deploy Backend to Render

1. Push `backend/` to a GitHub repository
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo → select the `backend/` root directory
4. Settings:
   - **Build Command**: `npm install && npx prisma generate && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
5. Add environment variables (Dashboard → Environment):
   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | Your Neon pooled connection string |
   | `DIRECT_URL` | Your Neon direct connection string |
   | `JWT_SECRET` | Generate: `openssl rand -base64 32` |
   | `GEMINI_API_KEY` | From [aistudio.google.com](https://aistudio.google.com) |
   | `GROQ_API_KEY` | From [console.groq.com](https://console.groq.com) |
   | `OPENROUTER_API_KEY` | From [openrouter.ai/keys](https://openrouter.ai/keys) |
   | `FRONTEND_URL` | `https://your-app.vercel.app` (set after Step 4) |
   | `PORT` | `4000` |
6. Deploy → Wait for health check to pass
7. Copy the Render URL (e.g., `https://benchmarkiq-api.onrender.com`)

---

## Step 3: Push Schema to Neon

From your local machine (with `.env` configured):
```bash
cd backend
npx prisma db push
npx tsx src/seed.ts                     # Seed default models
npx tsx prisma/seeds/promptTemplates.ts # Seed 20 template prompts
```

---

## Step 4: Deploy Frontend to Vercel

1. Push `frontend/` to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → New Project → Import repo
3. Set root directory to `frontend/`
4. Add environment variables:
   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | Your Render URL from Step 2 |
   | `NEXTAUTH_URL` | `https://your-app.vercel.app` |
   | `NEXTAUTH_SECRET` | Same value as backend's `JWT_SECRET` |
   | `AUTH_SECRET` | Same value as `NEXTAUTH_SECRET` |
5. Deploy

---

## Step 5: Connect Frontend ↔ Backend

1. Copy your Vercel domain (e.g., `https://benchmarkiq.vercel.app`)
2. Go to Render Dashboard → Environment → Update `FRONTEND_URL` with the Vercel URL
3. Redeploy the backend on Render

---

## Step 6: Verify

```bash
# Health check
curl https://benchmarkiq-api.onrender.com/api/health

# List models
curl https://benchmarkiq-api.onrender.com/api/models
```

Visit your Vercel URL → Register → Create a prompt → Run a benchmark 🎉

---

## Optional: Upstash Redis

For async benchmark processing (recommended for production):

1. Go to [upstash.com](https://upstash.com) → Create a Redis database
2. Copy the Redis URL
3. Add `UPSTASH_REDIS_URL` to Render environment variables
4. Redeploy

Without Redis, benchmarks still work — they just run synchronously.
