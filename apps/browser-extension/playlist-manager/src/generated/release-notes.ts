// AUTO-GENERATED from CHANGELOG.md by packages/build-tools/gen-release-notes.mjs.
// Do not edit by hand. Run `npm run release-notes` after editing the changelog.

export type ReleaseNoteSection = { heading: string; items: string[] };

export type ReleaseNoteEntry = { version: string; date: string; sections: ReleaseNoteSection[] };

export const releaseNotes: ReleaseNoteEntry[] = [
  {
    version: "1.4.0",
    date: "2026-12-25",
    sections: [
      {
        heading: "Added",
        items: [
          "Playlist watch progress & playtime summaries: video rows in Playlist Editor now include compact watched playtime (Watched N% · m:ss) and full watched / duration tooltips; Playlist Editor displays a live playlist-level completion/percentage/playtime summary bar; Saved local playlist cards show a live progress strip and completion badge; Watch History rows display matching ✓ Watched / Watched N% badges alongside playtime and clarify Cloud Sync deletion behavior.",
          "Web Portal Stable vs. Beta/Nightly release channel toggle (ReleaseChannelInstall) backed by /api/releases, plus an unlisted AMO-signed Firefox Beta .xpi build & signing pipeline (build-firefox-beta.js, sign-firefox-beta.js) with a side-by-side Gecko ID and self-hosted /api/firefox-beta-updates auto-update manifest.",
          "Automatic background metadata enrichment queue (yph_metadata_bg_queue) with MV3 alarm resume, polite batching/backoff, and live Playlist Editor cache refresh whenever videos or playlists are captured, added, or imported.",
          "Multi-format playlist export and import (JSON, CSV, and M3U / #EXTM3U) in Manage Playlists and Settings → Database Backup & Portable Restore, with RFC-4180 CSV escaping, formula neutralization, and smart single-playlist filenames (issue #135).",
          "Playlist Editor video rows now display live watched status and percentage (✓ Watched or Watched N%) on the metadata line below each title along with a subtle thumbnail progress bar, driven by local_yt_history and updated live as you watch.",
          "Web Portal theme switcher (System / Light / Dark with SSR zero-flash cookie) and 6-language i18n selector (en, es, fr, de, ar RTL, ja), custom production domain (https://iypm.mawqiei.net), automatic Beta channel hiding once Stable catches up, and server-cached GitHub star counts in /api/releases.",
          "Automated light & dark theme color consistency gates (verify-theme-tokens.js in npm run check and verify-theme-contrast.js in npm run test:extension across all 36 route × theme checks).",
          "Direct YouTube /watch HTML metadata extraction fallback with structured unavailability diagnostics, single-pass HTML entity decoding, passive watch-time metadata healing, and a dedicated YouTube Watch Page Scraper toggle (enableWatchPageScraping, default on) in Settings.",
          "Animated product demo GIF (docs/demo.gif) embedded in the repository README.",
          "Playlist Editor quick actions (Manage opens #/manage?select=<id> with the playlist pre-selected, paginated into view, and highlighted) plus automatic numbering for default local playlist names (New local playlist 2, New local playlist 3, ...) while preserving custom duplicate names.",
          "Release guard in npm run check: a PR into next fails if it adds a dated ## [X.Y.Z] - date section to CHANGELOG.md; only the release PR into main may.",
          "GitHub issue forms for bug reports (browser, versions, steps) and feature requests; blank issues are turned off.",
          "docs/RELEASING.md: store publishing automation guide (environment, secrets, usage). docs/EDGE_STORE_SUBMISSION.md, RELEASE_1.2.0.md, RELEASE_NOTES.md updated: Edge is published.",
          "publish-stores release job plus publish:edge / publish:chrome scripts (approval-gated via the store-release environment; dry-run supported).",
          "docs/TODO_RELEASE_AUTOMATION.md: checklist for automating store publishing.",
        ],
      },
      {
        heading: "Changed",
        items: [
          "Normalized LICENSE to standard MIT format for GitHub license detection and moved upstream attribution to NOTICE (#197).",
          "Removed the direct Delete quick-action button from the Playlist Editor header so destructive playlist deletion stays inside Manage Playlists with multi-step confirmation.",
          "Store publishing automation is ready: all nine store credentials (including CWS_EXTENSION_ID, verified 2026-12-25) are configured as GitHub remote repository secrets, publish-chrome.js / publish-edge.js now surface HTTP errors fast on failed store API calls, sync-version.mjs keeps portal FALLBACK_STABLE_TAG synced on stable versions, and verify-release-artifacts.js validates docs/firefox-release-metadata.json and portal fallback tag parity.",
          "Thumbnail archive settings polish (issue #11): replaced raw checkbox/button with shared ToggleSwitch and SimpleButton, added compact 16:9 120x68 JPEG downscaling when archiving thumbnails, and surfaced local thumbnail and metadata cache storage counters in Settings and System Info.",
          'Web Portal hero layout and Beta UX: Chrome, Firefox, and Edge install buttons now stay on a single row on desktop; simplified channel toggle to Stable/Beta with a shared release-notes link and expandable per-browser Beta install guide; updated GitHub CTA to "Star on GitHub" and removed em dashes from portal copy and user docs.',
          "Beta prereleases are cut on demand (Actions → Beta Release (next) → Run workflow) instead of on every push to next, which sent several release e-mails a day. Only the newest 3 betas are kept; official releases are unaffected.",
          "Dependabot skips TypeScript majors for the web portal (typescript-eslint supports TypeScript < 6.1). Docs now name Next.js 16, the version the portal runs.",
          'Microsoft Edge is now live on the Edge Add-ons store. README badge/table/links and the web portal "Add to Edge" button (now defaulting to the store URL) updated; Edge no longer "coming soon".',
          "docs/USER_GUIDE.md now opens with store install links for Chrome, Edge and Firefox; the README status block and support docs describe the current release state.",
          "CI runs on Node 24 / npm 11, the same toolchain used for local development, so lockfiles written locally (and by Dependabot) install cleanly in CI. The root package.json records packageManager and engines, and .nvmrc pins Node 24.",
          "Dependabot no longer opens PRs for Tailwind 4, TypeScript 7, @types/node newer than the Node runtime, or Playwright (which must move in every tree at once); these are bumped by hand.",
          "Svelte files reformatted for prettier-plugin-svelte 4.2, which puts inline tag text on its own lines (Svelte 5 trims that whitespace, so rendering is unchanged). The size caps for PlaylistVideo.svelte and History.svelte rise by the 6 and 2 lines the reformat added.",
        ],
      },
      {
        heading: "Fixed",
        items: [
          "Full database backup export/import now preserves canonical local_yt_history fields (timestamp, duration, lastWatchedAt, isCompleted) while remaining backward-compatible with legacy { t, dur, lastUpdated } backups, and restores clean canonical records on import/merge.",
          "Background stale metadata cache pruning (pruneStaleMetadataCache) now targets the active yph_metadata_db_v2 / metadata IndexedDB store, avoids initializing an empty DB on fresh profiles, and closes DB handles cleanly after pruning.",
          "Cloud Sync now ignores transient local keys (yph_context_menu_ids, yph_capture_jobs, yt_auth_token_cache) in addition to yph_metadata_bg_queue / yph_metadata_bg_updated_at, and coalesces timestamp-only playback ticks into a 25-second MV3-safe throttle window while completions, deletions, playlists, and settings still sync within 3 seconds.",
          "Watch tracking now guards async SPA navigations against stale listeners/timers (navGeneration + tracked resumeTimeout), honors the Track During Playback setting (ruleTrackDuringPlayback, default on, aligned across runtime and Settings UI), and preserves completed (✓ Watched) status when an already-finished video is reopened briefly.",
          "CSV/M3U playlist export and import now emit #EXTINF:-1 for unknown/zero durations, preserve duration_iso, views, and published_at on CSV round-trips, validate JSON import array items, and merge imported metadata via cacheScrapedMetadata without overwriting cached fields.",
          '"Play All" and "Play from here" on large local playlists no longer trigger Google\'s HTTP 400 URL-length error: /watch_videos?video_ids=... URLs are capped to 50 valid video IDs per tab with chunk size clamped to 1–50, multi-tab chunking capped at 10 tabs, custom youtubeServiceURL and URI-encoded playlist IDs honored on native remote URLs, and #yph_local_list= preserved across every chunked local tab.',
          '"Save current playlist" in the popup and right-click context menu now works directly on YouTube playlist pages (/playlist?list=..., desktop, mobile, and Watch Later/Liked lists) without needing to start playing a video first, with expanded DOM selectors, ytInitialData and playlist-page fallback, immediate scraped metadata caching, and a clear inline hint when the active tab is not a playlist.',
          'Deleting a pinned playlist (single delete, bulk delete, or clear all) now automatically prunes its ID from favoritePlaylistIds and watchLaterPlaylistId, refreshes the Sidebar and Pinned view reactively, and self-heals orphaned local pins so deleted playlists never leave broken "Playlist not found" links in the sidebar.',
          'Popup and context-menu tab capture reliability: mapped the "all-this-window-include" popup scope to "window", resolved unloaded/sleeping tabs via tab.pendingUrl, added support for additional YouTube URL variants (/watch/, /v/, /watch/<id>, youtube-nocookie.com, consent/attribution links), tolerated benign anchor URL hash/time changes, added inline popup error display, and fixed Firefox Android full-page popup anchor selection.',
          "Hardened extension background, context-menu, and OAuth flows: sleeping/pending tabs resolve via getTabUrl, clear-yph-history / delete-yph-history-item require trusted extension UI senders, Android tab OAuth awaits token caching before resolving, Google OAuth revocation uses POST form body instead of URL query params, and initial auth check verifies token expiry.",
          "Hardened Web Portal security & performance: added standard HTTP security headers (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy), scoped Supabase cookie proxy to /api/tokens (eliminating placeholder Supabase calls on public routes), removed the leftover mock /api/convert/spotify route, enforced a 5 MB payload limit + case-insensitive Bearer parsing + sanitized error messages on /api/sync, and aligned OpenGraph/Twitter metadata with localized titles/descriptions.",
          "The extension regression check now waits for the Manage view's bulk-selection bar instead of counting it once, which failed on slower CI runners.",
        ],
      },
      {
        heading: "Removed",
        items: [
          "The Android phone/TV companion prototype is on hold and no longer lives on next or main: apps/mobile-app, apps/smart-tv, packages/sync-crypto, the web portal /tv, /dashboard and /api/pair routes, and their E2E tests and CI steps. It was never released; the code is preserved on the feat/android-tv-companion branch.",
        ],
      },
      {
        heading: "Security",
        items: [
          "Dependency audits fail CI again on high/critical findings instead of only reporting them, and audit:all covers the root tree again.",
          "New verify-lockfiles.js gate in npm run check fails when any package.json and its lockfile disagree, before CI does.",
        ],
      },
    ],
  },
  {
    version: "1.3.0",
    date: "2026-11-05",
    sections: [
      {
        heading: "Added",
        items: [
          "Zero-knowledge sync core (first slice of add-encrypted-cross-device-sync): a Crockford-base32 sync key that is the only credential, PBKDF2-SHA256 key derivation with a domain-separated storage address, a validated snapshot envelope with monotonic revisions, AES-256-GCM packing that fails closed on any tampering, and category-based content selection (thumbnails off by default). No UI, no network and no engine yet — 45 unit tests cover round-trips, wrong keys, flipped bytes and truncated payloads.",
          "Cross-device sync UI with device pairing, capability-aware backend selection, encrypted file and Supabase transports, and explicit conflict reporting when a backend rejects stale writes. Custom HTTPS Supabase hosts are requested only when the user starts a sync.",
          'Sync Center transparency, diagnostics, and data-protection safeguards: a post-sync Sync Status Report dialog (SyncReportModal.svelte) with per-category uploaded/applied totals and cloud space ID; durable cross-session yph_last_sync_report persistence; per-backend Test connection checks inside both IYPM hosted and Your own Supabase project (including one-click "Copy SQL schema" bootstrap button and missing docs/sync-relay-v2.sql schema detection); a 4-emoji + 4-word Key check fingerprint badge; a configurable Sync Frequency card (SyncScheduleCard.svelte) with quick presets (Manual only, 5 min–24 hours), custom intervals (1 min–7 days), independent toggles for auto-sync on local edits and browser startup, and a live next-scheduled-check readout; automatic offline/metered network pause with online catch-up sync; a configurable conflict policy card (Automatic 3-way merge vs Last-write-wins); automatic rolling pre-sync local restore points (SyncSafetyCard.svelte) with one-click JSON export, portable JSON import/restore, and anti-mass-wipe override protection; per-record 150 KB preflight guards to isolate oversized playlists without blocking the library; retirement of the legacy v1 supabase-sync.ts bundle; an E2EE verified badge in SyncHero.svelte; automatic safety snapshot file download before disconnecting a sync key; network bandwidth upload/download payload byte tracking in SyncRunReport; visual relative time auto-refresh (30s interval); schema version validation reporting in Supabase connection tests; QR code generation (uqr) and camera/file scanning (jsQR) for seamless mobile/desktop Sync Key pairing without manual typing; a two-option onboarding redesign for new vs existing sync spaces; responsive mobile layout alignments ensuring count badges sit next to playlist titles; icon-only responsive collapse for header action buttons on small screens (<= 768px) to prevent mobile button overflow; iconized Copy and Show QR quick action buttons in SyncKeyCard.svelte; remote sync space purge via sync_delete_space RPC (SyncKeyAdvanced.svelte + purge-remote.ts) to permanently erase all encrypted cloud records without affecting local device data; camera permission denied / blocked diagnostic recovery banner in SyncQrModal.svelte and SyncQrCameraBanner.svelte with browser-tailored site settings recovery guidance; and automated CI guards for Firefox MV3 background reliability, message sender validation, and manifest domain allowlists.',
          'Moved "Local Storage" and "Database Backup & Portable Restore" cards from the Settings page to the Sync page; Sync Key card promoted to a full-width block at the top of Sync. Sync page now shares the masonry card layout with Settings.',
          "Pin frequently used playlists for quick access; the pinned list is managed separately from the full Saved and Manage views and migrates existing single-favorite settings.",
          "Automated beta releases: every merge to next now builds the extension and cuts a public GitHub Prerelease (vX.Y.Z-beta.N, manifest build X.Y.Z.N) with the Chrome, Edge and Firefox ZIPs attached, so builds can be tested before an official release. The version is derived per merge and never committed; the main official-release flow is unchanged.",
          "Unreleased desktop page context menu with seven capture scopes, bounded destination selection, searchable local/YouTube chooser, page import options, explicit remote Sync review, expiring capture jobs, progress and cancellation. Native captures keep tabs open by default; optional closure checks newly saved IDs and unchanged source tabs.",
          "npm run test:native-menu: repeatable verification of the real native context menu across five settings variants (default, saved off, builder off, menu off, link context). It asserts both the registered entries and the labels OCR'd from the browser's own menu, refuses to run on a stale dist/, and skips cleanly without X11 unless IYPM_REQUIRE_NATIVE_MENU=1.",
          "Shared background authority for playlist and builder writes with atomic revisions, conflict feedback and retry receipts. Add dependency-tree triage, runtime module packaging verification and disposable safety mutation checks. Verification is pending Hermes.",
          "Imported videos keep their duration badge: the label already rendered in the page DOM is converted to ISO-8601 and cached, instead of waiting for a per-video fetch. The watch tracker also matches every *.youtube.com/watch* page. shared/page-service.js is the single typed accessor for worker-published services, which repairs the stale capture-import.d.ts declaration that made npm run check fail.",
        ],
      },
      {
        heading: "Changed",
        items: [
          "Refreshed the playlist-manager toolchain and runtime packages (including Rollup 4, TypeScript 6, and Font Awesome 7); added the CSS module declaration required by TypeScript 6.",
          "Removed the unused Card.svelte component; the settings cards now render from the single global .card style, eliminating the global/scoped .card ambiguity.",
          "Added Playwright visual-regression baselines for the primary views (Settings, Saved, Manage, History; two widths × two themes) and a test:visual gate in CI, so a layout regression is caught before it ships.",
        ],
      },
      {
        heading: "Fixed",
        items: [
          "Cross-browser Sync v2 reliability across Firefox MV3 and Chrome MV3 (cfdef5e, 156f7c5, 1405024, 1601fec): guarded globalThis.window in sync-engine-registration.ts against SpiderMonkey's getter-only Window accessor (which crashed sync-engine.js on load in Firefox's MV3 background page and #/sync fallback); returned native Promises from Firefox MV3 runtime.onMessage listeners; invoked browser.permissions.request() synchronously on click before any await so Firefox preserves the transient user gesture for relay host permissions; bound IndexedDB shadows (yph_sync_shadow_v1) to space|relayUrl and purged stale foreign *.supabase.co relayUrl overrides on config load; fixed 3-way playlist merge for string[] video ID arrays (merge/playlist-videos.ts); wired background worker settings sync against storage.local + storage.sync (SYNCABLE_SETTING_KEYS, including favoritePlaylistIds and watchLaterPlaylistId); normalized local_yt_history .videoId and lastWatchedAt fields; advanced lastSeqByCollection across all enabled collections; and reused a single IDBDatabase connection in shadow-store.ts.",
          'Sync: the "Sync now" button\'s styling prop is passed as className, so it is no longer dropped. The sync-relay SQL and setup guide now create relay_snapshots(payload), matching the extension. Background polling and one pull start when the editor opens, not only on the Sync page. Accepted-key tests cover lowercase input and handwritten O/I/L glyphs.',
          'Watch history now works fully on the mobile YouTube site (m.youtube.com) in Firefox for Android, which differs from desktop Chrome in several ways: YouTube swaps the <video> element around pre-roll ads (the tracker now re-queries the live element and listens for media events at the document level); Firefox is served a different DOM (title and channel are read from ytVideoMetadataViewModel* rather than the slim-* classes Chrome gets, so entries no longer record as "Unknown Title"); resume polls until the real video is ready and any pre-roll ad has finished before seeking; and clicking a related video navigates in place without a reload, so a video-id poller re-initializes tracking on SPA navigation.',
          "The toolbar popup now fills the screen width on Firefox for Android instead of rendering as a fixed 420px block cropped into the corner: Firefox Android opens the action popup as a full-screen overlay but still reports it as a popup, so the mode classifier kept the desktop width. It now detects Firefox Android and uses full-page layout.",
          "A theme chosen in Settings is applied on the next start even when the browser's local cache is empty (fresh install, cleared storage, another synced device): the persisted value is retried after startup instead of silently falling back to the device theme.",
          "Web portal logo loaded slowly: public/icon.png and src/app/icon.png were both the 2.0 MB, 1437×1082 design original, so a 28 px logo and the favicon each downloaded two megabytes (and /_next/image?url=%2Ficon.png&w=128 returned the source unchanged — 2,018,306 bytes, 4.7 s on a cold cache). The original now lives outside public/ in apps/web-portal/assets/icon-master.png, and npm run assets:portal derives a 4.9 KiB WebP logo, a 41 KiB README icon, a 13 KiB favicon and a 106 KiB 1200×630 social card. The portal serves the logo directly (no image-optimizer hop) with a one-week stale-while-revalidate cache header, and verify-portal-assets.js fails npm run check if a print-resolution image is ever served again.",
          "Settings page layout: the card grid used CSS multi-column layout, which filled the left column top-to-bottom before the right column and left a large empty void under the shorter column on wide screens. Replaced it with a responsive CSS grid so cards read left-to-right, top-to-bottom, and standardized card padding and corner radius across all settings sections.",
          "Harden the unreleased context-menu capture path: exclude private tabs, validate YouTube URL schemes and video IDs, preserve clicked-tab selection and cross-window order, fall back from media URLs to watch-page URLs, and create new local playlists offline.",
          "Modal dialogs now dismiss when clicking or tapping the backdrop (the dimmed area outside the dialog) for every dialog size and pointer type, not just the navigation drawer. A press that starts inside the dialog and ends on the backdrop does not dismiss it, and non-dismissible dialogs (loading/progress) remain unaffected. Reject remote destinations until explicit review is available instead of silently making local copies; do not recreate missing favorite destinations.",
          'Context-menu settings are now honoured by removal instead of greying: disabling saved destinations or the playlist builder removes that branch, and the "Add YouTube tabs to …" label always names a destination that can actually be used.',
          "Sync exports only an explicit settings allowlist, never local sync credentials; stale or rejected writes remain visible as conflicts rather than marking the device up to date, and legacy close-tabs settings are removed from both storage areas after migration.",
          "Right-clicking a YouTube link that is not a video (channel, playlist, search) no longer captures the video that happens to be open. A link click resolves only the clicked link; the watch-page fallback still applies to page, video and image contexts.",
          "Menu reconciliation removes every entry the current settings no longer want, including after a service-worker restart, instead of only a hard-coded subset.",
          "A context-menu capture now saves to the destination its label names. When the configured destination belongs to a disabled family (saved vs. builder), the action falls back to an allowed one instead of offering an entry that fails on click.",
        ],
      },
    ],
  },
  {
    version: "1.2.1",
    date: "2026-10-27",
    sections: [
      {
        heading: "Fixed",
        items: [
          'Import from Page works on any regular web page again, not only pages whose channel could be detected: the popup no longer requires a channel name to scan a tab. Quantity 0 now means "all videos" (the injector treats it as unlimited), scrolling stops after three _consecutive_ stalled attempts instead of three attempts in total, and failures are reported inline under the form instead of in an alert() that dismissed the popup.',
          "Mobile UX improvements across the extension popup and SPA editor: touch targets now meet the 44px minimum on all interactive elements (ProfileDropdown avatar, dropdown menu items, modal actions, MultiSortModal controls, SearchInput clear button, ListRow drag handles, popup menu items, Header sign-in/create/menu-toggle buttons, Manage action buttons, PlaybackSettings info icon, checkboxes in ListRow/PlaylistVideo/BulkActionsBar); ConfirmationModal migrated to the shared Modal component with focus restoration and Escape handling; popup widths aligned to design tokens (--popup-max-width: calc(100vw - 32px)); sidebar drawer and header heights standardized via --header-height-mobile; tablet (768px) horizontal overflow fixed by correcting media query overlap in App.svelte. Phase 4 real-device verification (screenshots, manual Firefox Android test) remains pending.",
        ],
      },
      {
        heading: "Changed",
        items: [
          "Documentation restructured for handover: .ai-sync/HANDOFF.md is now a short, verified current-state file (branches, SHAs, pending work, known traps) instead of 650 lines of per-session narration; the old log is frozen in .ai-sync/HISTORY.md. PLAN.md and PROGRESS.md describe only scheduled and open work, docs/INDEX.md maps every document, and AGENTS.md opens with an explicit reading order. Removed docs/RELEASE_SPEC.md, which still instructed agents to release from main and contradicted docs/RELEASING.md, and moved three completed implementation plans out of the repository root into docs/archive/.",
          "Git workflow: next is the integration branch and main holds releases only. Work branches from next and PRs into it, squash-merged; a release is one squash-merged PR from next to main, tagged vX.Y.Z, after which main is merged back into next.",
          "CI and security workflows run on next as well as main.",
          "The extension E2E suite no longer breaks when the root and portal trees resolve different Playwright versions: CI now installs browsers for both trees, and verify-tooling-versions.js (in npm run check) fails with the fix instead of leaving a missing-executable error that reads like a flake.",
          "Dependabot now monitors all three npm trees: root, apps/web-portal and apps/browser-extension/playlist-manager. Previously only / was configured, so portal and extension dependencies received no update PRs at all. Each tree is grouped separately, and framework majors (next/react/react-dom, svelte) are ignored — they are migrations, not weekly chores.",
          "Vercel deployment fixed: rootDirectory removed from vercel.json (it is a project setting, not a config key) and guarded by verify-vercel-config.js, so deployments no longer fail at config parse.",
        ],
      },
    ],
  },
  {
    version: "1.2.0",
    date: "2026-10-26",
    sections: [
      {
        heading: "Added",
        items: [
          "Data Manager (#/metadata): shows how many cached videos are missing a title, channel or duration and repairs them — Re-scan, Refresh Missing Metadata, Remove Incomplete Entries, Clear All Cache, and per-entry Retry. Reachable from the sidebar (with a gap badge) and from Metadata settings.",
          "utils/metadata-completeness.ts: a single definition of a resolved entry (hasCompleteMetadata / needsAttention) shared by the badge, the stat cards and the gaps list, so the three counts can no longer disagree.",
          "30 new unit tests: metadata completeness (23) and forced-refresh semantics (7).",
          "CSS bundle verification tool (packages/build-tools/verify-css-bundle.js) enforcing no @import in Svelte components",
          "Developer CLI script (iypm.sh) with commands: status, features, changes, check, build",
          "Design token system as single source of truth (src/css/design-tokens.css)",
          "Responsive utility tokens and breakpoints for popup and page layouts",
          "Comprehensive test suites for metadata fallback, video metadata regression, thumbnail archive, theme store",
          "ESLint ignores property migration (replacing deprecated .eslintignore)",
          "Microsoft Edge (Chromium) support: derived MV3 manifest, store ZIP packaging, portal install button, and Edge Add-ons submission guide",
        ],
      },
      {
        heading: "Changed",
        items: [
          "Metadata refresh no longer destroys cached data. A forced refresh used to delete the IndexedDB rows before fetching, so an entry that only lacked a duration could lose its title and channel when the refetch failed. Ids are now marked in memory (services/refresh-registry.ts); successful results overwrite, failures leave the previous entry untouched.",
          "types/services.d.ts and types/window.d.ts became types/services.ts and types/window.ts (declare global + export {}). skipLibCheck skips every .d.ts, so the entire window API contract was previously unverified.",
          'BREAKING: Svelte components must no longer use <style> @import "..." </style> — global styles must be imported in src/main.ts',
          'Removed @import "../css/view-layout.css" from 14+ Svelte components',
          "Build and check scripts now run CSS bundle verification automatically",
          "Updated AGENTS.md with critical CSS & Component Styling Rules section",
          "Updated README.md with developer CLI documentation",
          "Edge manifest is generated from the Chrome manifest minus key/browser_specific_settings; no static Edge manifest is maintained",
          "Edge install button is gated by NEXT_PUBLIC_EDGE_STORE_URL until the store listing is approved",
          "In-app release notes are generated from this file (packages/build-tools/gen-release-notes.mjs). The modal previously carried a hand-copied history that had drifted into showing a 2020 entry for 1.2.0.",
          "The build installs extension dependencies with npm ci instead of npm install; npm 11 prunes a nested picomatch entry npm 10 requires, so a local build could silently break CI.",
        ],
      },
      {
        heading: "Fixed",
        items: [
          "A zero-length duration (PT0S, 0:00, 00:00:00) is treated as missing instead of satisfying the duration requirement — the bug that made videos with an unknown length look complete forever.",
          "getPlaylist is declared Promise<Playlist | null>, which it always was; copy/move and bulk delete now guard the null case instead of dereferencing it.",
          "Refresh reports how many entries actually resolved, and names the ones that did not, instead of echoing the requested count.",
          "refreshMetadataGaps() returned the request count when nothing resolved.",
          "GitHub UI issues and dependency alerts",
          "Stray @import statements in generated bundle.css that browsers ignored",
          "Vercel configuration for web-portal (rootDirectory set to apps/web-portal)",
          "The extension E2E suite had never executed an assertion: the fixture resolved the unpacked extension one directory short (apps/dist/chrome) while the build writes to <repo>/dist/chrome, so Chromium stalled on a missing --load-extension path until the 60s timeout. Two stale assertions replaced with ones that survive auth state.",
          "The Manage page's bulk action bar was declared as a snippet outside StickyHeader, so select-all, Merge, Save Offline, bulk Delete and privacy changes were unreachable.",
          "Closed dialogs painted as empty bordered boxes: the base dialog rule set display: flex, which outranks the browser's dialog:not([open]) { display: none }.",
          "Saving from the Playlist Builder called ytUpdatePlaylist() with a timestamp id that never existed on YouTube; the builder is now a local playlist.",
          "Videos added by quick-add while the builder was open were never shown, and saving cleared them.",
          "Restoring a backup created before thumbnail archiving replaced the database but left the old images on disk, which were then re-exported.",
          "iypm.sh reset always failed: clean deleted the tracked package-lock.json that npm ci requires.",
        ],
      },
    ],
  },
  {
    version: "1.1.1",
    date: "2026-08-26",
    sections: [
      {
        heading: "Changed",
        items: [
          "Version bump to 1.1.1 (submitted to Chrome Web Store and Firefox AMO)",
          "Chrome: Pending review (auto-publish on approval)",
          "Firefox Listed: Unreviewed (ID 6620554)",
          "Firefox Unlisted Test: v1.2.0.1 (ID 6620940)",
        ],
      },
    ],
  },
  {
    version: "1.1.0",
    date: "2026-08-26",
    sections: [
      {
        heading: "Added",
        items: [
          "Design token system & workflow analysis",
          "Responsive UI plan for phone, tablet, desktop",
          "Comprehensive UI/UX improvements for all display sizes",
        ],
      },
      {
        heading: "Changed",
        items: [
          "Improved responsive UX and hardened extension release",
          "Planned responsive popup and page layouts",
        ],
      },
      {
        heading: "Fixed",
        items: [
          "Keep playlist pagination compact and accessible",
          "Remove incorrect Next.js dependency from root package.json",
        ],
      },
    ],
  },
  {
    version: "1.0.x",
    date: "Earlier Releases",
    sections: [
      {
        heading: "Added",
        items: [
          "Initial project setup with MIT license",
          "Browser extension (MV3) for Chrome and Firefox",
          "Web portal (Next.js 15 + Tailwind + shadcn/ui)",
          "IndexedDB video metadata storage with multi-tier fetch engine",
          "Supabase cloud sync with bidirectional delta-sync",
          "Full database backup/restore (JSON, CSV, M3U)",
          "Tab harvester, batch add, right-click context menus",
          "Bulk operations: merge, split, deduplicate, smart sort",
          "Cross-device sync (optional, encrypted)",
        ],
      },
    ],
  },
];
