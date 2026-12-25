# Web Portal (`apps/web-portal/`)

Next.js 16 (App Router) + TypeScript + Tailwind CSS + shadcn/ui marketing site for Independent YouTube Playlist Manager.

## Commands (from repository root)

```bash
npm run web          # Dev server → http://localhost:3000
npm run web:build    # Production build
npm run web:test     # Playwright end-to-end tests
```

## Structure

- `src/app/` — App Router pages, layout, API routes (`/api/releases`, `/api/firefox-beta-updates`, `/api/sync`, `/api/tokens`)
- `src/components/landing/` — Marketing landing page sections (Navbar, Footer, etc.)
- `src/components/ui/` — shadcn/ui primitives
- `supabase/schema.sql` — PostgreSQL schema with Row-Level Security

## Environment

Optional Supabase integration reads from `apps/web-portal/.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

Without these, the site runs in graceful offline/demo mode.

See the [root README](../README.md) and [AGENTS.md](../../AGENTS.md) for the full project architecture.
