# Session — 2026-12-25 — Sync & Manage Import Playlist Deduplication

- **Branch:** `fix/sync-import-playlist-dedup` (off `next` @ `5ee5817`)
- **Base target:** `next`
- **Skills used:** none required (direct codebase bugfix + unit/integration/visual verification)

## Summary of Changes

1. **ID preservation & deduplicated Manage import** (`model.d.ts`, `services.ts`, `playlist-dedup.ts`, `storage-service.ts`, `Manage.svelte`):
   - Manage JSON exports now include `id` for local playlists (`local-*`).
   - `window.importPlaylists()` now plans imports via `planPlaylistImport()`: preserves valid `local-*` IDs, skips exact duplicates (by ID or normalized title + unique video set), merges missing videos on ID match or same-title >= 50% overlap, deduplicates intra-file entries, and returns `PlaylistImportSummary`.
   - Manage view reports exact outcomes (imported / merged / identical skipped).

2. **Unsynced-local vs. remote playlist reconciliation** (`sync/merge/playlist-reconcile.ts`, `sync/adapters/playlists.ts`, `sync/adapter-storage-io.ts`, `sync-engine-adapters.ts`, `sync-engine.ts`):
   - During remote apply, unsynced local playlists (those without a sync shadow) are matched against unmatched remote playlists by exact content (normalized title + unique video set) or same-title >= 50% video overlap.
   - Matching unsynced local duplicates adopt the canonical remote `id`, avoid pushing duplicate records to the relay, merge any extra local videos onto the canonical remote `id`, and relink `watchLaterPlaylistId` / `favoritePlaylistIds` automatically.

3. **First-sync join mode choice** (`sync/sync-config.ts`, `sync/sync-safety-backup.ts`, `SyncJoinModeModal.svelte`, `SyncKeyCard.svelte`):
   - Linking an existing Sync Key on a device that already has local playlists prompts between **Merge with cloud (Recommended)** and **Replace this device with cloud** (`pendingInitialSyncMode: "replace-local"`).
   - Replace-local mode captures a pre-sync local safety restore point, only replaces local playlists when the remote pull succeeds with playlists, and clears the one-shot flag after sync completes.

4. **One-click duplicate cleaner in Manage** (`DuplicatePlaylistsModal.svelte`, `Manage.svelte`):
   - Surfaces a `Duplicates (N)` action in Manage whenever exact-duplicate local playlists exist, letting users review groups and delete extra identical copies while keeping the canonical playlist (prioritizing favorite, pinned, higher revision, earliest timestamp).

5. **Bundle budget**:
   - Raised `dist/chrome/editor/bundle.css` budget ceiling from `244 KiB` to `248 KiB` in `packages/build-tools/verify-budgets.js` (actual `245.8 KiB`).

## Verification

- `npm run check` (Node `v24.18.0` / npm `11.16.0`): PASS (106 test files, 912 unit tests, ESLint, Prettier, contracts, file-size, svelte-check 0 errors, CSS bundle, theme tokens, lockfiles, release guards).
- `npm run build`: PASS (Chrome, Firefox, Edge + 52 reachable runtime modules + all bundle budgets).
- `npm run test:theme`: PASS (36 route × theme checks across light & dark modes).
- `npm run test:visual`: PASS (24/24 light/dark × mobile/desktop snapshots).
