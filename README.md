# Co-op Compass

A job application tracker built for co-op and internship searches. Save postings from a link, move them through your pipeline on a drag-and-drop board, and see where your search actually stands.

**Live:** https://co-op-compass-tvb6.vercel.app · **Try it without an account:** https://co-op-compass-tvb6.vercel.app/demo

## Features

- **Pipeline board** — Saved → Applied → Interview → Offer / Rejected, with keyboard-accessible drag and drop and a dense table view
- **Auto-fill from link** — paste a posting URL and the company, role, location and logo are filled in for you
- **Bulk import** — paste a list of links, review the parsed rows, import them in one go
- **Deadlines** — chips turn amber three days out and red when overdue
- **Status history** — every move is recorded, so each application has a timeline
- **Analytics** — response rate, pipeline funnel, weekly volume, average days in each stage
- **Keyboard first** — `N` to add, `/` to search, `⌘K` command menu
- **Export** — download everything as CSV or JSON
- **Demo mode** — the full app on sample data, stored only in your browser

## Architecture

```
Browser ── Clerk session token ──▶ Cloudflare Worker (Hono) ──▶ D1 (SQLite)
   │                                       └──▶ KV (rate limiting)
   └── Next.js 16 on Vercel (UI + Clerk auth)
```

- **Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Radix UI, TanStack Query, dnd-kit, Recharts
- **API:** Hono on Cloudflare Workers. Verifies Clerk session JWTs against Clerk's JWKS; the user ID comes only from the verified token
- **Database:** Cloudflare D1 with SQL migrations in `migrations/`. Board order uses fractional indexing with automatic rebalancing
- **Rate limiting:** per-user fixed window backed by KV (120 req/min, 20 req/min for link lookups)
- **Shared contract:** `src/shared/contract.ts` holds the Zod schemas used by both the API and the UI

All of it runs on free tiers (Vercel Hobby, Cloudflare Workers/D1/KV, Clerk).

## Project structure

```
src/
  app/          Next.js routes: landing, /demo, /dashboard, auth pages
  components/   board, application drawer & forms, analytics, app shell, ui primitives
  lib/          data repositories (API + demo), analytics, positions, filters, export
  shared/       API contract shared by frontend and worker
  worker/       Hono API: routes, auth + rate-limit middleware, D1 repository
migrations/     D1 schema
```

## Local development

Requires Node 22+.

```bash
npm install --legacy-peer-deps
cp .env.example .env.local          # add your Clerk keys
npm run db:migrate:local            # create the local D1 database
npm run dev:worker                  # API on http://localhost:8787
npm run dev                         # app on http://localhost:3000
```

The worker reads `CLERK_ISSUER`, `CLERK_JWKS_URL` and `ALLOWED_ORIGINS` from `wrangler.toml`. Point them at your own Clerk instance if you fork this.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `npm run dev:worker` | Run the app / the API locally |
| `npm test` | Unit and component tests (Vitest) |
| `npm run lint` | ESLint |
| `npm run build` | Production build of the app |
| `npm run deploy:worker` | Apply D1 migrations and deploy the API |

## Deployment

- **API:** `npm run deploy:worker` (requires `wrangler login`)
- **App:** Vercel deploys on push to `main`. Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` and `NEXT_PUBLIC_API_URL` (the worker URL)
- **CI:** GitHub Actions runs lint, typecheck, tests and a build on every push and pull request

## License

MIT
