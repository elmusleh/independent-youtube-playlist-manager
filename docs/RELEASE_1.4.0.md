# Release 1.4.0

Minor feature and reliability release spanning the browser extension, Web Portal, and automated multi-store release pipeline.

## Highlights

### Extension Features

1. **Multi-Format Export & Import (JSON, CSV, M3U / #EXTM3U)** — export and import playlists from Manage Playlists and Settings with RFC-4180 CSV escaping, spreadsheet formula neutralization, smart single-playlist filenames, `#EXTINF:-1` unknown duration handling, full CSV metadata round-trips (`duration_iso`, `views`, `published_at`), JSON structure validation, and non-destructive metadata cache merging.
2. **Automatic Background Metadata Enrichment & Watch-Page Fallback** — durable MV3 alarm-resumed enrichment queue (`yph_metadata_bg_queue`) with live Playlist Editor refresh, direct YouTube `/watch` HTML fallback with structured unavailability diagnostics and single-pass HTML entity decoding, passive watch-time metadata healing, and a dedicated **YouTube Watch Page Scraper** toggle (`enableWatchPageScraping`, default on) in Settings.
3. **Live Watch Progress & Playtime Summaries** — Playlist Editor video rows show live watched badges, percentages, and playtime (`Watched N% · m:ss`), Playlist Editor shows a live playlist-level completion/playtime summary bar, Saved playlist cards show progress strips and completion badges, and Watch History rows match with unified badges and Cloud Sync deletion notes.
4. **Save Current Playlist on Playlist Pages** — popup and context-menu "Save current playlist" works directly on YouTube `/playlist?list=...` pages (desktop, mobile, Watch Later, Liked) without starting playback first, with `ytInitialData`/HTML fallback and immediate scraped metadata caching.
5. **Large-Playlist Play All Guard** — caps `/watch_videos?video_ids=...` URLs to 50 valid video IDs per tab (clamping chunk size `1..50` and max tabs to `10`), honors custom `youtubeServiceURL` and URI-encodes playlist IDs, and tags every chunked local tab with `#yph_local_list=`.
6. **Theme & Color Consistency Gates** — automated build-time token validation (`verify-theme-tokens.js`) and live Chromium light/dark contrast verification (`verify-theme-contrast.js` across 36 route × theme checks).

### Reliability, Sync & Security Fixes

- **Unified `local_yt_history` Backup Schema** — full database backups now preserve canonical `timestamp`, `duration`, `lastWatchedAt`, and `isCompleted` fields (while remaining backward-compatible with legacy `{ t, dur, lastUpdated }` backups) and restore clean canonical records in both merge and overwrite modes.
- **Sync v2 Traffic Reduction** — ignores transient local storage keys (`yph_metadata_bg_queue`, `yph_metadata_bg_updated_at`, `yph_context_menu_ids`, `yph_capture_jobs`, `yt_auth_token_cache`) and coalesces continuous playback ticks into a 25-second MV3-safe window while keeping completions, deletions, playlists, and settings on a 3-second fast flush.
- **Watch Tracker, Cache Pruning & OAuth Hardening** — `navGeneration` SPA navigation guards + tracked `resumeTimeout` cleanup in `watch-tracker.js`; sticky completed status; aligned `ruleTrackDuringPlayback` default (`true`) across runtime and Settings; `pruneStaleMetadataCache()` fixed to prune `yph_metadata_db_v2` / `metadata` safely and close handles; `getTabUrl` sleeping-tab resolution; `permittedUI(sender)` guards on history deletion commands; awaited Android tab OAuth token caching; `POST` body for Google OAuth revocation; expiry check on initial auth load.
- **Pinned Favorites & Editor Polish** — deleting playlists auto-prunes `favoritePlaylistIds` / `watchLaterPlaylistId` reactively; Playlist Editor `Manage` quick action deep-links into `#/manage?select=<id>`; removed direct `Delete` button from Playlist Editor header; compact 120×68 JPEG thumbnail archiving with storage counters in Settings & System Info.

### Web Portal & Release Pipeline

- **Web Portal (`https://iypm.mawqiei.net`)** — System/Light/Dark SSR zero-flash theme switcher, 6-language i18n selector (`en`, `es`, `fr`, `de`, `ar` RTL, `ja`), Stable vs. Beta channel switcher (auto-hides Beta once Stable catches up), server-cached GitHub star counts in `/api/releases`, unlisted AMO-signed Firefox Beta `.xpi` pipeline + `/api/firefox-beta-updates`, HTTP security headers, scoped Supabase cookie proxy, 5 MiB `/api/sync` limit, and removal of the leftover mock `/api/convert/spotify` route.
- **Automated Store Publishing** — approval-gated `publish-stores` job in `.github/workflows/release.yml` with hardened `publish-chrome.js` / `publish-edge.js` HTTP checks, synced `FALLBACK_STABLE_TAG`, automated `docs/firefox-release-metadata.json` verification, and normalized MIT `LICENSE` + `NOTICE` attribution.

## Store Status

| Store            | Status                                                        |
| ---------------- | ------------------------------------------------------------- |
| Chrome Web Store | Automated submission via `release.yml` (`store-release` gate) |
| Edge Add-ons     | Automated submission via `release.yml` (`store-release` gate) |
| Firefox AMO      | Automated submission via `release.yml` (`store-release` gate) |

## Verification

```bash
RELEASE_GUARD_BASE=main npm run check   # ESLint, Prettier, Vitest (104 files / 885+ tests), contracts, file-size, svelte-check, theme-tokens, lockfiles, release-artifacts
npm run pack                            # Chrome, Firefox, Edge store-ready ZIPs + bundle budgets
npm run test:extension                  # 102 route/viewport checks, 13 interaction groups, 36 light/dark contrast checks, Firefox background, popup contract, Edge package
npm run test:visual                     # 24/24 light/dark × mobile/desktop Playwright snapshots
npm run web:build                       # Next.js 16 production build + eslint + tsc --noEmit
npm run audit:all                       # 0 vulnerabilities across root, extension, and portal trees
```
