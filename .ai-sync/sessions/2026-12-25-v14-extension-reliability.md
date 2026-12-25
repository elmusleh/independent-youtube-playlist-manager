# Session: v1.4.0 Extension Reliability, Backup Schema & Watch-Page Toggle

- **Date:** 2026-12-25
- **Branch:** `fix/v1.4-extension-reliability-and-backup` (off `origin/next` after PR #192)
- **Worktree:** `/home/steve/dev/iypm-worktrees/v14-extension-fixes`

## Changes

1. **Unify `local_yt_history` backup export/import schema (P0-3):**
   - `schema-normalizer.ts` (`normalizeHistoryRecord`): reads canonical `timestamp`/`duration`/`lastWatchedAt` (with fallback to legacy `t`/`dur`/`lastUpdated`/`watchedAt`) and outputs both canonical and legacy fields.
   - `backup-service.ts`: restores canonical `local_yt_history` entries on import, compares canonical timestamps/completion in merge mode, and updates stale fallback manifest version from `"2.12.10"` to `"1.4.0"`.
   - Added unit and round-trip tests in `schema-normalizer.test.ts`, `backup-service.export.test.ts`, and `backup-service.restore.test.ts`.
2. **Sync noise reduction & background cache pruning (P1-1, P1-2):**
   - Added `yph_context_menu_ids`, `yph_capture_jobs`, and `yt_auth_token_cache` to `IGNORED_STORAGE_KEYS` in `sync-engine-registration.ts` (+ test).
   - Fixed `pruneStaleMetadataCache()` in `background/history.js` to open `yph_metadata_db_v2` / `metadata` (safely aborting `oldVersion === 0` upgrade so fresh profiles are not initialized with an empty store) and close the DB handle after transactions.
3. **Watch-tracker SPA navigation & settings parity (P1-3, P1-4):**
   - Added `navGeneration` guards across every `await` in `content-scripts/watch-tracker.js` plus tracked `resumeTimeout` cancellation in `teardown()` and on immediate resume.
   - Aligned `HistorySettings.svelte` (`ruleTrackDuringPlayback ?? true`) and `model.d.ts` comment with the runtime default (`true`).
4. **Playlist export/import & Play All hardening (P1-5, P1-7):**
   - `playlist-export.ts`: emit `#EXTINF:-1` for unknown/0 durations, preserve `duration_iso`/`views`/`published_at` on CSV import, validate JSON playlist array items (+ tests).
   - `storage-service.ts` & `video-service.ts`: merge CSV/M3U imported metadata via `cacheScrapedMetadata` instead of overwriting existing cached fields.
   - `play-all-urls.ts`: honor custom `youtubeServiceURL` and URI-encode `playlistId` on native remote URLs, and append `#yph_local_list=` to every local chunked tab (+ tests).
5. **Background, context-menu & OAuth hardening (P2-1, P2-2):**
   - `background.js` & `context-menus.js`: use `getTabUrl` for sleeping/pending tabs, enforce `permittedUI(sender)` on `clear-yph-history` and `delete-yph-history-item`, remove dead `enqueue-playlist-mutation` stub and redundant `isLocal` branch.
   - `youtube-auth.ts`: await `cacheToken()` before settling `fetchTokenViaTab`, send Google OAuth revoke as `POST` form body instead of GET query string, and check `Date.now() < c.expiry` in initial auth check.
6. **Watch-page metadata toggle (Improvement #4):**
   - Added `enableWatchPageScraping` (`default: true`) across `model.d.ts`, `storage-service.ts`, `settings-selector.ts`, `metadata-engines.ts`, `youtube-api.ts`, and `MetadataSettings.svelte`, plus unit tests and updated Settings visual snapshots.
