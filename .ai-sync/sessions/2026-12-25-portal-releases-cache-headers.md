# Session: Prevent stale build-time release snapshots and oscillation in web portal

- **Date:** 2026-12-25
- **Branch:** `fix/portal-releases-cache-headers` (off `origin/next` @ `5ee5817`, PR #199)
- **Worktree:** `/home/steve/dev/iypm-worktrees/fix-portal-releases-cache-headers`
- **Skills used:** `cdn-caching` (`/home/steve/.gemini/config/plugins/vercel-plugin/skills/cdn-caching/SKILL.md`), `env-vars` (`/home/steve/.gemini/config/plugins/vercel-plugin/skills/env-vars/SKILL.md`)

## Root Cause

1. When `release: v1.4.0` merged to `main` (03:35:33 UTC), Vercel built `apps/web-portal` at 03:36:04 UTC — 2m 49s before GitHub Release `v1.4.0` was published (03:38:53 UTC). Because `/api/releases` and `/api/firefox-beta-updates` exported `revalidate = 300`, Next.js 16 statically prerendered both routes (`○`), baking `v1.3.0` + `1.4.0-beta.34` into an immutable `PRERENDER` blob (`etag: "698d4a49..."`).
2. Combining `export const revalidate = 300` with a manual `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` caused Vercel to revert back to the build-time `PRERENDER` blob (`v1.3.0`) every ~15 minutes once the edge cache expired, oscillating indefinitely between `v1.3.0` and `v1.4.0`.
3. Secondary hardening gaps:
   - Error/rate-limit fallbacks were cached on the CDN (`s-maxage=60, swr=120`) instead of `no-store`, risking temporary beta disappearance or version flicker under GitHub's 60 req/hr unauthenticated shared IP limit.
   - `per_page=15` + array-order `.find()` could miss stable after 15+ betas or pick an out-of-order release.
   - `parseReleaseTag()` only matched `-beta.N` (not `-alpha.N` / `-rc.N`).

## Changes

- `apps/web-portal/src/lib/releases.ts`:
  - Added `compareReleaseTags()` with full `alpha < beta < rc < stable` semver precedence and numeric prerelease comparison; upgraded `isBetaNewerThanStable()` and `betaTagToNumericVersion()` accordingly.
  - Updated `fetchGitHubReleases()` to fetch `/releases?per_page=30` and `/releases/latest` in parallel with `cache: "no-store"` and a 5s `AbortSignal.timeout()`, merging and deduplicating so stable is never pushed off page 1 by many betas.
  - Added in-memory last-known-good snapshots (`getLastKnownReleases()`, `getLastKnownStars()`) so transient GitHub outages/rate-limits do not flicker back to hardcoded fallbacks or drop active betas.
  - Updated `summarizeReleaseChannels()` to select highest-semver stable and prerelease explicitly (not array order) and added `pickLatestSignedFirefoxBeta()` so Firefox Beta updates always pick the highest-semver prerelease carrying a signed `.xpi`.
  - Updated `releaseCacheHeaders()` (`Cache-Control: public, max-age=0, must-revalidate` + `CDN-Cache-Control` + `Vercel-CDN-Cache-Control`) and added `noStoreHeaders()` for degraded responses.
- `apps/web-portal/src/app/api/releases/route.ts` and `apps/web-portal/src/app/api/firefox-beta-updates/route.ts`:
  - Kept `export const dynamic = "force-dynamic"` so neither endpoint is ever prerendered at build time.
  - Serve healthy responses with `releaseCacheHeaders()` and degraded/LKG responses with `noStoreHeaders()` (and HTTP `503` on cold-start upstream failure for `/api/firefox-beta-updates`).
- `apps/web-portal/.env.example`:
  - Documented optional server-only `GITHUB_TOKEN` for raising GitHub REST API limits on Vercel.
- `apps/web-portal/src/lib/releases.test.ts`:
  - Expanded to 18 unit tests covering semver precedence, out-of-order releases, `/releases/latest` merge, signed `.xpi` selection, last-known-good fallback under 403 rate limits, and `releaseCacheHeaders()` / `noStoreHeaders()`.

## Verification

- `npx vitest run apps/web-portal/src/lib/releases.test.ts` — 18/18 passed.
- `cd apps/web-portal && npm run lint` — passed with 0 warnings/errors.
- `npm run web:build`, `npm run check`, and `npm run build` (Node 24 / npm 11) — verified clean; `/api/releases` and `/api/firefox-beta-updates` build as `ƒ (Dynamic)`.
