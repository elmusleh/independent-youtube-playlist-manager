# HANDOFF — current state

> State, not narrative. Older entries (2026-11-01 … 2026-11-06) were retired to
> `HISTORY.md` on 2026-11-29. Trust this file until the repo disagrees.

## Snapshot (2026-12-25)

| Item                        | State                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `main`                      | **v1.4.0** (released 2026-12-25 via PR #196, tag `v1.4.0`)                                                                               |
| `next`                      | `71e67c9` (synced with `main` after v1.4.0 release) — all v1.4.0 features, audit fixes, MIT `LICENSE`/`NOTICE`, and docs landed          |
| Open PRs / Alerts           | 0 open PRs, 0 Dependabot alerts, 0 CodeQL alerts, 0 npm vulnerabilities across all 3 trees                                               |
| Store Secrets (`gh`)        | **9/9 configured** as repository secrets (`CWS_EXTENSION_ID` verified 2026-12-25); `store-release` approval gate active                  |
| `feat/android-tv-companion` | **parked** Android phone/TV prototype, from `next` @ `89dc96f`. On hold by owner; do not merge to next                                   |
| `feat/sync-usage-stats`     | Local unpushed branch (`e673fe6`, 6 commits, includes `AGENTS.md` + unapplied SQL migrations `0005–0007`) — preserved for future release |
| Stores                      | Chrome, Edge, Firefox listings live; v1.4.0 submits automatically after `v1.4.0` tag + `store-release` approval                          |

## 2026-12-25 — v1.4.0 Release Shipped

- **Merged PRs into `next` (`71e67c9`):**
  - **#185–#190**: release automation docs, portal auto-hide Beta channel, custom domain `iypm.mawqiei.net`, theme/color consistency gates (`verify-theme-tokens.js` + `verify-theme-contrast.js`), removed PlaylistEditor direct Delete button, and Watch-page metadata extraction + CodeQL single-pass HTML entity decoder.
  - **#191–#193**: Sync v2 playback-tick coalescing & `ruleTrackDuringPlayback` fix; playlist watch-progress playtime & playlist-level progress summaries; cleaned `AGENTS.md` session-notice rule.
  - **#194** (`340df11`): unified `local_yt_history` backup export/import schema, ignored transient sync keys, fixed `pruneStaleMetadataCache()` for `yph_metadata_db_v2`, guarded `watch-tracker.js` async SPA navigations & `resumeTimeout`, aligned `HistorySettings.svelte` default, fixed M3U `-1` duration / CSV metadata round-trips / JSON validation / `cacheScrapedMetadata` merge, fixed `play-all-urls.ts` custom host / encoding / chunked `#yph_local_list=`, hardened `background.js` / `context-menus.js` / `youtube-auth.ts`, and added `enableWatchPageScraping` Settings toggle + updated 4 Settings visual baselines.
  - **#195** (`433fa68`): added Web Portal HTTP security headers, scoped `src/proxy.ts` to `/api/tokens`, removed mock `/api/convert/spotify`, hardened `/api/sync`, moved GitHub stars fetch server-side into `/api/releases`, aligned OG/Twitter metadata, hardened `publish-chrome.js` / `publish-edge.js` / `sync-version.mjs` / `verify-release-artifacts.js`, and updated `docs/firefox-release-metadata.json`, `docs/edge-release-metadata.json`, `docs/PRIVACY_POLICY.md`, `docs/RELEASING.md`, `docs/RELEASE_NOTES.md`, `CHANGELOG.md`, and `SUGGESTIONS.md`.
  - **#197** (`543b0f0`): normalized `LICENSE` to standard MIT format for GitHub detection and moved upstream attribution to `NOTICE`.
- **Closed/cleaned:** closed superseded PR #178 (`feat/portal-beta-live-main → main`), deleted stale remote/local branches (`chore/fix-dependabot-vulns`, `feat/v1.4-android-tv-support`, `revert/v1.4.0-release`) and merged worktrees; preserved future feature branches (`feat/android-tv-companion`, `feat/sync-usage-stats`).
- **Release PR (`release/v1.4.0 → main`, PR #196):** dated `CHANGELOG.md` `[1.4.0] - 2026-12-25`, regenerated `src/generated/release-notes.ts`, created `docs/RELEASE_1.4.0.md`, updated `README.md`, `docs/INDEX.md`, `.ai-sync/HANDOFF.md`, and `.ai-sync/PROGRESS.md`.

**Remaining post-tag owner step:**

- Approve the **`store-release`** environment prompt in GitHub Actions (`release.yml` for tag `v1.4.0`) to submit automatically to Edge, Chrome, and Firefox, then inspect each store step log.

## Snapshot (2026-12-24)

| Item                        | State                                                                                                                       |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `main`                      | `076a8d4` — **v1.3.0**, latest release (tag `v1.3.0`); web-portal-only **PR #178** open (12/12 green, awaiting owner merge) |
| `next`                      | `6a324f2` — 1.4.0 **in development**, unreleased; latest signed beta prerelease: `1.4.0-beta.34` (unlisted AMO `.xpi` live) |
| Open PRs / Alerts           | 1 open PR (#178 web-portal-only → `main`, all checks green), 0 open Dependabot alerts, 0 open CodeQL alerts                 |
| `feat/android-tv-companion` | **parked** Android phone/TV prototype, from `next` @ `89dc96f`. On hold by owner; do not merge to next                      |
| Stores                      | Chrome, Edge, Firefox listings live (links in `README.md`)                                                                  |

## 2026-12-24 — Web Portal Theme Switcher (System/Light/Dark) + Multi-Language Footer (`feat/portal-theme-i18n`)

- **Worktree & Branch:** `/home/steve/dev/iypm-worktrees/portal-theme-i18n` on `feat/portal-theme-i18n` off `origin/next` (`6a324f2`), isolated from the main checkout where PR #178 (`feat/portal-beta-live-main`) was concurrently active (`1df3b8f` → `ff505ed`).
- **Theme Switcher (`ThemeToggle.tsx`, `lib/theme.ts`, `PreferencesProvider.tsx`, `globals.css`, `tailwind.config.ts`, `layout.tsx`):**
  - Cookie-backed SSR zero-flash `system | light | dark` theme (`iypm_theme` cookie + `<html data-theme>` + Tailwind custom `dark` variant matching `[data-theme="dark"]` and `@media (prefers-color-scheme: dark)` when not `light`), mirroring `/home/steve/dev/labturns`.
  - Synchronized instant theme transitions (`html.theme-switching`) so off-screen elements never lag during theme switches.
- **Language Selector & 6-Locale i18n (`LanguageToggle.tsx`, `lib/i18n.ts`, `lib/translations.ts`):**
  - Cookie-backed SSR locale (`iypm_locale` cookie + `<html lang dir>`) with compact footer popover next to `ThemeToggle`.
  - Complete translations for **6 popular languages**: English (`en`), Spanish (`es`), French (`fr`), German (`de`), Arabic (`ar`, full `dir="rtl"` + `<bdi dir="ltr">` for version tags/URLs), and Japanese (`ja`).
- **Footer & Mobile CLS Polish (`Footer.tsx`, `ReleaseChannelInstall.tsx`, `page.tsx`, `Navbar.tsx`):**
  - Single-line desktop footer at `1440px` with responsive mobile stacking; tightened `< 360px` channel tab pill padding to eliminate 320px CLS when `/api/releases` populates `1.4.0-beta.34`.
- **Logo Redesign (Deferred — Current Logo Kept):**
  - Initial AI-generated candidates were rejected by owner; current `icon-master.png` and all portal/extension icons remain unchanged. Recorded as a future item in `.ai-sync/PROGRESS.md` until a higher-craft design is ready.
- **Skills used:** `localization-design` (`/home/steve/.agents/skills/localization-design/SKILL.md`), `dark-mode-design` (`/home/steve/.agents/skills/dark-mode-design/SKILL.md`).

## 2026-12-24 — Security cleanup & 8-feature roadmap landed on `next` (PRs #165–#174)

All 10 PRs passed 12/12 GitHub Actions checks and were squash-merged into `next`:

- **PR #165** (`7ead19e`): bumped `vite` 8.3.5 → 8.4.5 (critical RCE advisory).
- **PR #166** (`d490d0b`): consolidated Dependabot PRs #162–#164 and resolved `postcss-selector-parser` / `semver` advisories across all 3 trees (`root`, `playlist-manager`, `web-portal`).
- **PR #167** (`b6cdfbb`): fixed popup tab-capture scope mapping (`all-this-window-include` → `window`), unloaded/sleeping tab resolution via `tab.pendingUrl`, expanded YouTube URL parsing, benign anchor URL tolerance, inline popup errors, and Firefox Android full-page popup anchor fallback; extracted `background/capture-tabs.js`.
- **PR #168** (`656bfef`): fixed Google HTTP 400 URL overflow on "Play All" for large local playlists by hard-capping `/watch_videos?video_ids=...` to 50 valid IDs per tab (`play-all-urls.ts`), clamping chunk size to `1..50`, and capping auto-opened tabs to 10.
- **PR #169** (`fe0ded4`): pruned deleted playlist IDs from `favoritePlaylistIds` and `watchLaterPlaylistId`, self-healed orphaned `local-*` pins, and made `Sidebar.svelte` / `Pinned.svelte` refresh reactively.
- **PR #170** (`979a4af`): added `Manage` (`#/manage?select=<id>` pre-selection + auto-pagination + scroll/highlight) and direct `Delete` quick actions (`PlaylistQuickActions.svelte`) in `PlaylistEditor.svelte`, plus auto-incremented default local playlist names (`shared/playlist-naming.js`).
- **PR #171** (`ea24839`): added live watched status & percentage (`✓ Watched` / `Watched N%`) and thumbnail progress strip to `PlaylistVideo.svelte` (`watch-progress.ts`, `WatchProgressBadge.svelte`).
- **PR #172** (`a37b857`, closes `#135`): added multi-format playlist export and import (**JSON, CSV, M3U / #EXTM3U**) in Manage Playlists (`ExportFormatModal.svelte`) and Settings (`BackupSettings.svelte`), backed by `services/playlist-export.ts`; raised `bundle.css` budget ceiling to `244 KiB` and updated 4 `settings` visual snapshots.
- **PR #173** (`ac9c7d6`): added durable background metadata enrichment queue (`background/metadata-queue.js`, `yph_metadata_bg_queue`) with MV3 alarm resume, polite 25-video batching/backoff, `autoFetchMetadata` opt-out/resume support, and live Playlist Editor cache refresh (`editor-metadata-sync.ts`).
- **PR #174** (`7aadbb3`): added responsive Stable vs. Beta/Nightly channel switch (`ReleaseChannelInstall.tsx`) on the Web Portal backed by `/api/releases`, plus unlisted AMO-signed Firefox Beta `.xpi` packaging/signing (`build-firefox-beta.js`, `sign-firefox-beta.js`, side-by-side Gecko ID `independent-yt-playlist-manager-beta@elmusleh.github.io`, `/api/firefox-beta-updates`, and `.github/workflows/beta-release.yml` wiring).
- **Beta Prerelease `1.4.0-beta.34`**: cut via `Beta Release (next)` with `AMO_API_KEY`/`AMO_API_SECRET` repository secrets; Mozilla-signed unlisted `independent-youtube-playlist-manager-firefox-beta.xpi` attached to GitHub Releases.
- **PR #176** (`c5ccf98`): polished Web Portal layout (Chrome/Firefox/Edge single horizontal row on tablet/desktop, `Stable | Beta` switch, shared release-notes link + expandable per-browser Beta install guide, `Star on GitHub` CTA, `Changelog` footer link) and removed em dashes across `apps/web-portal/src/`, `README.md`, `docs/USER_GUIDE.md`, `docs/SUPPORT.md`, and `docs/RELEASE_NOTES.md`.
- **PR #177** (`6a324f2`): full `/playlist?list=...` support for **Save current playlist** (popup + context menu) without playing a video first (`shared/playlist-page.js`, expanded `get-playlist-video-ids.js`, `ytInitialData`/HTML fallback, Watch Later `WL`/Liked `LL` support, scraped metadata caching, clean inline popup hint).
- **PR #178 (open → `main`, 12/12 green)**: web-portal-only update + `main` lockfile security audit fixes; ready for owner review/squash-merge to publish the Stable/Beta UI and `/api/firefox-beta-updates` to `https://iypm.vercel.app`.

**Integrated `next` (`6a324f2`) verification:**

- `npm run check`: PASS (99 test files, 845 unit tests, ESLint, Prettier, contracts, file-size, svelte-check, CSS bundle, lockfiles, release guards).
- `npm run build`: PASS (Chrome, Firefox, Edge + 53 reachable runtime modules + budgets).
- `npm run test:extension`: PASS (102 route/viewport checks, 13 interaction groups, Firefox background boot, popup sizing contract, Edge package check, 0 runtime errors).
- `npm run test:visual`: PASS (24/24 light/dark × mobile/desktop snapshots).
- Cross-device Playwright checks: PASS (0px overflow across 320px–1440px; Chrome/Firefox/Edge verified on identical `y` coordinate row across 768px/1024px/1440px in both Stable and Beta modes).

**Owner actions:**

- Review/merge **PR #178** into `main` to publish the updated Stable/Beta portal and `/api/firefox-beta-updates` to `https://iypm.vercel.app` (no extension release triggered).
- Optionally run **Actions → Beta Release (next) → Run workflow** to publish a newer beta `.xpi` that also includes PR #177 (`Save current playlist` on `/playlist?list=...`).

## Snapshot (2026-11-29)

| Item                        | State                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `main`                      | `076a8d4` — **v1.3.0**, latest release (tag `v1.3.0`)                                                  |
| `next`                      | 1.4.0 **in development**, unreleased; versions already read `1.4.0`; betas publish as `1.4.0-beta.N`   |
| `chore/realign-next-1.4`    | merged into `next` as PR #124 (2026-11-29)                                                             |
| `feat/android-tv-companion` | **parked** Android phone/TV prototype, from `next` @ `89dc96f`. On hold by owner; do not merge to next |
| Stores                      | Chrome, Edge, Firefox listings live (links in `README.md`)                                             |

## 2026-12-11 — `chore/security-audit-fixes`

- Advisories for `cross-spawn` (critical, Windows-only), `minimatch` and `terser` — all
  dev-only (production audits are 0 in every tree) — left Dependabot PRs #144, #146–#151
  each blocked: each fixed one tree while the audit gates check all three, which also
  blocked the weekly group PRs #136–#138.
- Fix: `npm audit fix` (Node 24 / npm 11) in all three trees, plus security-update groups
  per tree in `.github/dependabot.yml`. Remaining: 3 moderate dev-only `glob` findings via
  `rollup-plugin-copy` (only "fix" is a breaking downgrade; below the `high` gate).
- After merge: Dependabot auto-closes #144, #146–#151; rebase #136–#138 so they auto-merge.

## What the 2026-11-29 session did (`chore/realign-next-1.4`)

1. Recovered 7 commits that existed only in the local `next` (Edge live docs, store
   publishing job, GUIDELINES/PREFERENCES) and rebased them onto `origin/next`.
2. Undid the accidental 1.4.0 release record: the dated `[1.4.0]` changelog section is
   gone; 1.4 work is under `[Unreleased]`. (`main` had already been rolled back to v1.3.0;
   there is no `v1.4.0` tag.)
3. Parked the Android/TV companion: removed `apps/mobile-app`, `apps/smart-tv`,
   `packages/sync-crypto`, portal `/tv`, `/dashboard`, `/api/pair` and their components,
   `tests/e2e/`, root workspaces, CI steps and Dependabot entries. Shared tooling that
   arrived in the same PR (#91) was kept (release-artifact and manifest-integrity guards,
   file-size ratchet, visual baselines).
4. Toolchain: CI on Node 24 / npm 11 (matches local dev; npm 10 rejected npm 11
   lockfiles — the "Missing: picomatch" failures). `packageManager` + `engines` + `.nvmrc`.
   New `verify-lockfiles.js` gate in `npm run check`. Audit steps fail on high/critical again.
5. Dependabot: ignores Tailwind 4, TypeScript 7, `@types/node` > 24 and Playwright.
6. Docs: user-guide store table (Chrome/Edge/Firefox), README status block, support and
   platform docs mark the companion apps "on hold", AGENTS.md release rule tightened.

GitHub, same session: closed Dependabot PRs #92, #97–#107, #109, #110, #116, #121
(parked directories or ignored majors), each with a reason. Pushing was blocked by the
session's permissions, so neither `chore/realign-next-1.4` nor `feat/android-tv-companion`
is on GitHub yet, and no PR exists. Branch protection on `main` is unchanged (see Traps).

## Next steps

1. PR for `chore/release-guard-and-templates` (release guard, issue forms, Dependabot
   TypeScript skip for the portal, Next.js 16 in docs) — review and merge into `next`.
2. Dependabot is clear: #122, #125–#128, #131 merged; #130 (TypeScript 7 for the portal)
   closed with `@dependabot ignore this major version`. CodeQL default setup no longer
   scans Java/Kotlin — re-enable it if the Android branch returns.
3. Owner: close issue #113; decide `main` protection (see Traps); delete or correct
   `docs/process/DAILY_ANALYSIS_2026_11_06.md`.
4. Verify fixes for issues #10, #11, #13, #14 before replying (draft replies for owner OK).
5. Owner picks the remaining 1.4 scope from `PLAN.md`; store secrets per
   `docs/TODO_RELEASE_AUTOMATION.md`.

## Traps

- **Never release without the owner asking for that release.** Agents must not use an
  admin override. `main` protection today: required checks, linear history, conversation
  resolution, `enforce_admins` on, 0 required approvals. Requiring 1 approval would block
  the owner too (no self-approval) unless `enforce_admins` is turned off — owner decision.
- Use npm 11 / Node 24 for lockfiles. `npm run check` fails on lockfile drift.
- Local `next` holds 7 pre-rebase commits that are already on `origin/next` under new
  hashes; branch from `origin/next` (or reset local `next` with owner OK).
- Playwright must match across trees (`verify-tooling-versions.js`).
- Untracked, not committed: `.agentsroom/` (tool cache) and
  `docs/process/DAILY_ANALYSIS_2026_11_06.md` (owner's; it wrongly calls v1.4 release-ready).
