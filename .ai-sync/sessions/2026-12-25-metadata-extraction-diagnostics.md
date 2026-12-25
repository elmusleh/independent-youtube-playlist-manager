# Session Note — Metadata Cache Poisoning, Watch-Page Fallback & Diagnostics

- **Date:** 2026-12-25
- **Branch:** `fix/metadata-extraction-and-diagnostics` (off `origin/next` @ `05240f1`)
- **Worktree:** `/home/steve/dev/iypm-worktrees/fix-metadata-extraction`
- **Skills used:** None required beyond project `AGENTS.md` architecture and theme-token guidelines.

## Root Causes Addressed

1. **Cache poisoning on transient failures:** `PlaylistEditor.svelte` tagged failed fetches in memory as `[Unavailable Video]` / `[Unavailable]`, then immediately ran `savePlaylist({ silent: true })` → `performSave()` → `dbPutMetadataBatch()`, where `normalizeVideoMeta()` promoted `title === "[Unavailable Video]"` to a permanent `isUnavailable: true` tombstone in IndexedDB.
2. **No-op `Clean → Refetch from Source`:** `handleClean("refetch")` passed `force = false` for missing-metadata videos, causing `enrichVideoMetadata()` to short-circuit on cached `isUnavailable: true` tombstones without making any network requests.
3. **Live videos failing extraction:** Embed-disabled videos failed both `/embed/` and `/oembed`; `LOGIN_REQUIRED` (age-restricted / bot-check) was blindly classified as terminal `isPrivate: true`; Innertube fired 25×5 concurrent POSTs; and no direct `/watch?v=` HTML fallback existed.

## Changes

- **Cache & Refetch Fixes:**
  - `utils/editor-metadata-sync.ts`: extracted `buildSaveMetadataBatch()` (skips transient `[Unavailable Video]` placeholders), `hydrateVideoFromCache()` (preserves `isUnavailable`, `unavailableReason`, `statusDetail`), and `findVideosNeedingRefetch()`.
  - `components/PlaylistEditor.svelte`: wired `Clean → Refetch from Source` to always pass `force: true` and treat placeholder titles/channels as missing.
  - `utils/metadata-completeness.ts` & `services/schema-normalizer.ts`: added `"[unavailable video]"` / `"[unavailable]"` to placeholder sets; cleared stale unavailable fields when real metadata resolves.
- **Extraction Engine Upgrades:**
  - `utils/youtube-playability.ts`: added `classifyPlayability()` (distinguishes `deleted`, `private`, `age_restricted`, `region_blocked`, `members_only`, `embed_disabled`, `bot_blocked`, `fetch_failed`, `broken`) and shared `formatUnavailableInfo()`.
  - `utils/youtube-watch-parser.ts`: added brace-balanced `extractJsonObjectAfter()`, `parseWatchPageHtml()` (with `<meta>`/`<link>` fallback), and `parseEmbedPageHtml()` (supports `embedded_player_response`).
  - `services/youtube-metadata-tiers.ts` & `services/youtube-api.ts`: added `/watch?v={id}` HTML fallback tier (with credentialed retry for age-restricted/members-only videos), bounded concurrency (`runWithConcurrency`), and stopped treating `/oembed` HTTP 400 as terminal.
  - `services/metadata-engines.ts`: documented the new `watch-page` tier in Data Manager.
- **Diagnostics UI & Passive Healing:**
  - `components/PlaylistVideo.svelte`, `components/metadata/MetadataUnavailableList.svelte`, `components/metadata/MetadataIssueQueue.svelte`, `utils/metadata-queue.ts`: show structured reason badges, YouTube's `statusDetail`, direct "Open on YouTube" links, and a `Restricted (age / region / blocked)` filter.
  - `background/history.js`: passively heals IndexedDB metadata (`healMetadataFromWatch`) and notifies open editor tabs (`yph_metadata_bg_updated_at`) whenever the user visits/watches a video directly on YouTube.

## Verification

- `npm run format && npm run check`: PASS (101 test files, 865 tests, ESLint, Prettier, contracts, file-size ratchet, `svelte-check`, CSS bundle, manifests, lockfiles).
- `npm run build`: PASS (`dist/chrome`, `dist/firefox`, `dist/edge`, 53 reachable runtime modules, all bundle budgets passed).
