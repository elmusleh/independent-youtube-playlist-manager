# Session Note — 2026-12-25 — Watched Playtime, Playlist-Level Progress & History Parity (PR 2)

- **Worktree:** `/home/steve/dev/iypm-worktrees/watch-progress-playtime`
- **Branch:** `feat/watch-progress-playtime-and-playlist-badges` (off `origin/next` @ `890dea8`)
- **Skills used:** None required (project guidance in `AGENTS.md`, `design-tokens.css`, and theme/visual gates).

## Changes

1. **`apps/browser-extension/playlist-manager/src/utils/watch-progress.ts`** + **`watch-progress.test.ts`**
   - Added `formatWatchTime`, `playtimeLabel` / `compactPlaytime` / `tooltip` on `WatchProgressInfo`, and `computePlaylistWatchProgress()` for aggregate playlist completion, percentage, and watched playtime.
2. **`WatchProgressBadge.svelte`**
   - Displays compact watched playtime inline (`Watched N% · m:ss`) and rich `watched / duration` tooltip on hover, with optional `showPlaytime` prop for views that already render playtime separately.
3. **`PlaylistProgressSummary.svelte`** + **`PlaylistEditor.svelte`**
   - Added live playlist-level progress summary bar in `PlaylistEditor`'s sticky `subBar` (`✓ Completed` or `X/Y watched · N%`, total watched playtime, and progress track) driven by `local_yt_history` (works locally and via Cloud Sync).
4. **`WatchProgressBadge.svelte`** + **`PlaylistCard.svelte`** + **`Saved.svelte`**
   - Reused `WatchProgressBadge` to render a thumbnail progress strip and compact completion/percentage badge (with playtime tooltip) on local playlist cards in Saved Playlists, updated live from `local_yt_history`.
5. **`History.svelte`** + **`HistorySettings.svelte`**
   - Unified History rows onto `WatchProgressBadge` + `formatWatchTime` (keeping `History.svelte` below its 748-line ratchet cap) and clarified that clearing/deleting or pruning history propagates across synced devices when Cloud Sync is enabled.
