# Session — 2026-12-26 — Web Portal Static CDN Caching & Quota Hardening (`perf/portal-static-cache`)

- **Repo:** `/home/steve/dev/independent-youtube-playlist-manager`
- **Worktree:** `/home/steve/dev/worktrees/independent-youtube-playlist-manager/perf-portal-static-cache`
- **Branch:** `perf/portal-static-cache` (branched from `github/next` @ `7c71e3e`)
- **Skills used:** `cdn-caching` (`/home/steve/.gemini/config/plugins/vercel-plugin/skills/cdn-caching/SKILL.md`)

## Changes

- **`apps/web-portal/src/app/layout.tsx` & `apps/web-portal/src/components/PreferencesProvider.tsx`**: Removed `await cookies()` from `RootLayout` and `generateMetadata()`, replacing it with static `metadata`, a pre-paint allowlist cookie init script (preserving zero-FOUC theme & RTL locale startup), and `useSyncExternalStore` hydration in `PreferencesProvider`. Converts `/` from dynamic SSR (`0%` cached, `2.46s` avg function duration, `42.9%` cold starts) to a statically prerendered CDN-cached route (`○ /`).
- **`apps/web-portal/src/lib/releases.ts` & `releases.test.ts`**: Raised `RELEASES_REVALIDATE_SECONDS` from `300` (5 min) to `900` (15 min; `stale-while-revalidate=1800`) to cut GitHub API origin calls 3× on `/api/releases` and `/api/firefox-beta-updates`.
- **`apps/web-portal/src/lib/site.ts`, `layout.tsx`, `preferences.test.ts`**: Added `SPEED_INSIGHTS_SAMPLE_RATE = 0.25` to `<SpeedInsights />` to protect Vercel Hobby's shared 10K/30d team quota.
- **`CHANGELOG.md` & `SUGGESTIONS.md`**: Recorded changes under `[Unreleased]` and appended new Vercel/portal optimization suggestions (#63–#67).

## Notes

- Left `apps/web-portal/vercel.json` untouched to avoid conflicts with `chore/vercel-beta-preview-only` (`b6e0ae2`).
- Checked live Vercel env vars via `vercel env ls`: `iypm` currently has `0` environment variables configured (`GITHUB_TOKEN` is unset — flagged to owner).
