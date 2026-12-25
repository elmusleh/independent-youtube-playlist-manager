# Session: Prevent stale build-time release snapshots in web portal

- **Date:** 2026-12-25
- **Branch:** `fix/portal-releases-cache-headers` (off `origin/next` @ `5ee5817`)
- **Skills used:** `cdn-caching` (`/home/steve/.gemini/config/plugins/vercel-plugin/skills/cdn-caching/SKILL.md`)

## Root Cause

When `release: v1.4.0` merged to `main` (04:35:33 +01:00), Vercel immediately built `apps/web-portal` (~04:36) before the GitHub Release `v1.4.0` was published (04:38:53 +01:00). Because `/api/releases` and `/api/firefox-beta-updates` exported `revalidate = 300`, Next.js statically prerendered them at build time, baking `v1.3.0` / `1.4.0-beta.34` into the ISR cache. Under `stale-while-revalidate`, the first visitor hours later still received the stale build-time snapshot. Additionally, `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` had `s-maxage` stripped by Vercel, leaving bare `cache-control: public` for browsers.

## Changes

- `apps/web-portal/src/lib/releases.ts`:
  - Added `releaseCacheHeaders()` returning `Cache-Control: public, max-age=0, must-revalidate` and `CDN-Cache-Control: public, s-maxage=<ttl>, stale-while-revalidate=<swr>`.
  - Switched `fetchGitHubReleases()` and `fetchGitHubStars()` to `cache: "no-store"` so Next.js does not layer a hidden Data Cache behind the CDN cache.
- `apps/web-portal/src/app/api/releases/route.ts` and `apps/web-portal/src/app/api/firefox-beta-updates/route.ts`:
  - Replaced `export const revalidate = 300` with `export const dynamic = "force-dynamic"` so neither endpoint is statically prerendered at build time.
  - Applied `releaseCacheHeaders()` (`300/600` on success, `60/120` on fallback/error).
- `apps/web-portal/src/lib/releases.test.ts`:
  - Added unit tests for `releaseCacheHeaders()`.

## Verification

- `npx vitest run apps/web-portal/src/lib/releases.test.ts` — 11/11 passed.
- `npm run web:build` — passed; confirmed `/api/releases` and `/api/firefox-beta-updates` build as `ƒ (Dynamic)`.
- `cd apps/web-portal && npm run lint` — passed with 0 warnings/errors.
- `npm run check` and `npm run build` (under Node 24 / npm 11) — passed cleanly.
