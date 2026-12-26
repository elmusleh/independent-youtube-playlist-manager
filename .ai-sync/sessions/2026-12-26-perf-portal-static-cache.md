# Session — 2026-12-26 — Web Portal Static CDN Caching, Static Guard, CSP & Quota Hardening (`perf/portal-static-cache`)

- **Repo:** `/home/steve/dev/independent-youtube-playlist-manager`
- **Worktree:** `/home/steve/dev/worktrees/independent-youtube-playlist-manager/perf-portal-static-cache`
- **Branch:** `perf/portal-static-cache` (branched from `github/next` @ `7c71e3e`)
- **Skills used:** `cdn-caching` (`/home/steve/.gemini/config/plugins/vercel-plugin/skills/cdn-caching/SKILL.md`), `create-skill` (`/home/steve/.agents/skills/create-skill/SKILL.md`)

## Changes

- **`apps/web-portal/src/app/layout.tsx` & `apps/web-portal/src/components/PreferencesProvider.tsx`**: Removed `await cookies()` from `RootLayout` and `generateMetadata()`, replacing it with static `metadata`, a pre-paint allowlist cookie init script (preserving zero-FOUC theme & RTL locale startup), and `useSyncExternalStore` hydration in `PreferencesProvider`. Converts `/` from dynamic SSR (`0%` cached, `2.46s` avg function duration, `42.9%` cold starts) to a statically prerendered CDN-cached route (`○ /`).
- **`apps/web-portal/src/lib/releases.ts` & `releases.test.ts`**: Raised `RELEASES_REVALIDATE_SECONDS` from `300` (5 min) to `900` (15 min; `stale-while-revalidate=1800`) to cut GitHub API origin calls 3× on `/api/releases` and `/api/firefox-beta-updates`.
- **`apps/web-portal/src/lib/site.ts`, `layout.tsx`, `preferences.test.ts`**: Added `SPEED_INSIGHTS_SAMPLE_RATE = 0.25` to `<SpeedInsights />` to protect Vercel Hobby's shared 10K/30d team quota.
- **`packages/build-tools/verify-portal-static.js`, `verify-portal-static.test.js`, `package.json`**: Added an automated guard in `npm run check` blocking dynamic request APIs (`next/headers`, `connection()`, `force-dynamic`, `revalidate = 0`) in portal `layout.tsx`/`page.tsx` and checking `.next/prerender-manifest.json` when present.
- **`apps/web-portal/src/lib/csp.ts`, `csp.test.ts`, `apps/web-portal/next.config.ts`**: Added static-compatible `Content-Security-Policy` and `Strict-Transport-Security` headers while preserving 100% CDN static prerendering.
- **`packages/build-tools/verify-portal.js`**: Extended live portal verification to assert the `Content-Security-Policy` header, Dark + Arabic RTL cookie persistence across full reload, and zero React hydration or CSP console violations.
- **`CHANGELOG.md` & `SUGGESTIONS.md`**: Recorded changes under `[Unreleased]` and replaced completed items (#63–#67) with fresh follow-up suggestions.

## Account / Live Vercel Actions Verified

- Confirmed `GITHUB_TOKEN` (`iypm-vercel-releases-readonly`) is configured as a **Team Shared Environment Variable** (`Production and Preview`) and linked to `iypm` (note: `vercel env ls` only displays project-scoped variables).
- Published free Hobby Vercel Firewall rate-limit rule `Rate limit API routes` (`rule_rate_limit_api_routes_USKVvl`, `/api/*`, 60 req/60s per IP → 429) on `iypm`.
- Removed empty CLI-created `deepsec-huh7` project after confirming 0 deployments, 0 domains, and 0 env vars.
- Left `apps/web-portal/vercel.json` and `docs/DEPLOYMENT.md` untouched to avoid conflicts with `chore/vercel-beta-preview-only` (`b6e0ae2`).
