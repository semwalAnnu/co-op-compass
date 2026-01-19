# Deployment Guide (Vercel)

Your project is configured for **Next.js on Vercel**. Follow these steps to enable auto-deploy on git push.

## 1. Push to GitHub
Ensure your latest code is pushed to your GitHub repository:
```bash
git add .
git commit -m "Prepare for deployment"
git push origin main
```

## 2. Connect to Vercel
1. Go to [Vercel Dashboard](https://vercel.com/dashboard).
2. Click **"Add New..."** -> **"Project"**.
3. Select your GitHub repository (`co-op-compass`).
4. Vercel will auto-detect Next.js.

## 3. Environment Variables (Critical!)
Before clicking "Deploy", expand the **"Environment Variables"** section and add these keys (from your `.env.local`):

| Key | Value |
|-----|-------|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | *Your Clerk Public Key* |
| `CLERK_SECRET_KEY` | *Your Clerk Secret Key* |
| `API_SECRET` | *Your Generated API Secret* |
| `WORKER_URL` | *Your Cloudflare Worker URL (e.g., https://your-worker.workers.dev)* |

> **Note:** Do NOT use `localhost` for `WORKER_URL` in production. You must deploy your backend worker to Cloudflare first (using `npx wrangler deploy`) and use that URL here.

## 4. Deploy
Click **"Deploy"**. Vercel will build your site. Any future push to the `main` branch will automatically trigger a new deployment.
