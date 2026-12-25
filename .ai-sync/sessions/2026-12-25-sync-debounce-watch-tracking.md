# Session Note — 2026-12-25 — Sync Debounce & Watch-Tracking Hardening (PR 1)

- **Worktree:** `/home/steve/dev/iypm-worktrees/sync-debounce-watch-tracking`
- **Branch:** `fix/sync-debounce-and-watch-tracking` (off `origin/next` @ `890dea8`)
- **Skills used:** None required (project guidance in `AGENTS.md` and sync/testing docs).

## Changes

1. **`apps/browser-extension/playlist-manager/src/services/sync-engine-registration.ts`**
   - Added `yph_metadata_bg_queue` and `yph_metadata_bg_updated_at` to `IGNORED_STORAGE_KEYS` so background metadata enrichment and passive watch-heal writes do not wake cloud sync.
   - Added two-tier `storage.onChanged` auto-sync scheduling: `25_000 ms` non-resetting throttle window for timestamp-only `local_yt_history` playback ticks (cutting continuous-watch relay RPCs by ~80% while staying below Chrome's 30s MV3 service-worker idle limit), while preserving `3_000 ms` fast debounce for completion transitions, first-watch entries, deletions/clears, playlists, and settings.
   - Cleared pending auto-sync timers on `sync-now` and when `autoSyncOnChange` is turned off.
2. **`apps/browser-extension/content-scripts/watch-tracker.js`**
   - Defaulted `ruleTrackDuringPlayback` to `data.ruleTrackDuringPlayback !== false` (matching `DEFAULT_SETTINGS.ruleTrackDuringPlayback: true`) and honored it before periodic `timeupdate` saves while keeping pause/ended/unload and completion-threshold triggers intact.
3. **`apps/browser-extension/background/history.js`**
   - Made `isCompleted` sticky in `saveHistory()` and preserved `Math.max(t, existing.timestamp)` when briefly reopening an already-completed video so `✓ Watched` status and playtime do not regress across synced devices.
4. **Tests**
   - Extended `sync-engine-registration.test.ts` for ignored metadata keys, 25s playback tick coalescing, and 3s fast flush on completion/deletion.
   - Added `apps/browser-extension/playlist-manager/src/utils/history-save.test.ts` covering normal completion and sticky completion on reopen.
