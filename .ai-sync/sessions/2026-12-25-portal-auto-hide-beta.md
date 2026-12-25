# Session Note: Auto-hide Inactive Beta Release Channel in Web Portal

- **Date:** 2026-12-25
- **Branch:** `feat/portal-auto-hide-beta` (base: `origin/next` @ `05240f1`)
- **Worktree:** `/home/steve/dev/worktrees/independent-youtube-playlist-manager/portal-auto-hide-beta`
- **Skills used:** None needed (pure TypeScript / Next.js portal change covered by project guidance).

## Changes

- `apps/web-portal/src/lib/releases.ts`:
  - Added `isBetaNewerThanStable(betaTag, stableTag)` semver comparison (`1.4.0-beta.34 < v1.4.0`, `1.5.0-beta.1 > v1.4.0`).
  - Added `hasActiveBeta` to `ReleaseChannelsSummary` while keeping `beta` metadata intact for `/api/firefox-beta-updates`.
  - Extracted shared `fetchGitHubReleases()` with optional `GITHUB_TOKEN` auth and centralized `FALLBACK_STABLE_TAG`.
- `apps/web-portal/src/app/api/releases/route.ts` & `apps/web-portal/src/app/api/firefox-beta-updates/route.ts`:
  - Switched both routes to shared `fetchGitHubReleases()`.
- `apps/web-portal/src/components/landing/ReleaseChannelInstall.tsx`:
  - Conditionally renders the Stable/Beta channel switcher only when `releases?.hasActiveBeta` is `true`, avoiding stale or empty Beta tabs when Stable is up to date.
- `apps/web-portal/src/lib/releases.test.ts`:
  - Added 8 unit tests covering semver precedence, `betaTagToNumericVersion`, active/superseded beta transitions, drafts, and fallback behavior.

## Verification

- `npx vitest run apps/web-portal/src/lib/releases.test.ts`: 8/8 passed.
- `npm run lint`, `npm run format:check`, `npm run test` (101 test files), `svelte-check`, CSS/Vercel/asset checks: passed (`verify-lockfiles.js` failed on pre-existing `apps/browser-extension/playlist-manager` lockfile drift unrelated to this PR).
- `apps/web-portal`: `npm run build` (Next.js 16.5.3 Turbopack) and `npm run lint` passed with 0 errors.
