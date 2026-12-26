# Suggestions Ledger

Every improvement/next-step suggestion offered to the owner is recorded here so
it is never repeated. After each implementation, append the new suggestions
(see `~/dev/AGENTS.md` § Post-Implementation Suggestions). Delete an entry once it is
implemented — the commit and `CHANGELOG.md` record finished work. Tag `[skip]` if
declined, `[accepted]` if queued.

## Pending

1. Migrate the remaining `global.css` form-element base styles to tokens —
   `input/button/select/textarea` still uses `0.4em` / `2px` magic values that
   ignore `--space-*` / `--radius-*`. (Best practices)
2. Add the `/playlist` editor route to the visual snapshot matrix — the
   EditorToolbar isn't snapshotted, so a toolbar regression has no pixel guard. (Testing)
3. Assert the `.is-stuck` elevation in the sticky test — the "floating nav"
   shadow isn't asserted, only the pin geometry is. (Testing)
4. Submit the existing Chrome build to Opera/Brave/Vivaldi stores (zero code
   change, store listings only). Priority 70% (High value) [Best practices].
   What: publish the already-built Chrome ZIP to additional Chromium stores.
   Why: multiplies discoverability at near-zero engineering cost.
   How: create dev accounts, upload dist/chrome ZIP, reuse Chrome listing copy.
5. Add GitHub topics/tags (`youtube`, `playlist-manager`, `browser-extension`,
   `webextension`, `svelte`, `firefox-android`) and a Discussions tab. Priority
   60% (Nice to have) [Professionalism].
6. Add partial i18n (de, ar, es) to multiply addressable audience. Priority
   55% (Nice to have) [Best practices].
7. Enable GitHub Discussions for feature requests; keep Issues for bugs. Priority
   50% (Nice to have) [Professionalism].

8. Implement the interactive Manual Conflict Review Queue modal on `#/sync`.
   Priority 78% (High value) [Professionalism]. What: turn the "Manual review queue
   (Coming soon)" option in `SyncConflictCard.svelte` into an interactive diff
   drawer where users can pick local, remote, or merged values when both devices
   edited the same playlist or setting offline. Why: gives power users full control
   over ambiguous edits instead of silently resolving ties by timestamp. How: store
   unresolved `{ collection, id, local, remote, base }` records in
   `yph_sync_conflict_queue`, show a badge count on `SyncConflictCard.svelte`, and
   apply the chosen winner via existing adapter write helpers.
9. Add per-device "Revoke / Remove stale device" tombstones in `SyncDevicesCard`.
   Priority 64% (Nice to have) [Professionalism]. What: allow removing old or
   reinstalled browser profiles from the Synced Devices list on `#/sync` without
   wiping the entire cloud space. Why: reinstalling or testing unpacked profiles
   accumulates orphaned device entries that inflate the synced-device count. How:
   write a `deleted: true` tombstone record in `adapters/devices.ts`, filter
   tombstoned devices out of `yph_sync_devices`, and prompt active revoked devices
   to re-pair or rotate the sync key.
10. Add a dedicated `[SYNC]` filter pill in System Logs (`#/logs`). Priority 52%
    (Nice to have) [Professionalism]. What: add a one-click "Sync only" filter chip
    on `#/logs` that filters `yph_system_logs` to `[SYNC]` entries and offers "Copy
    redacted sync diagnostics". Why: makes troubleshooting cross-device sync fast
    for non-technical users without scrolling past unrelated scraper or YouTube API
    logs. How: add a category chip in the Logs view header that filters
    `entry.message.startsWith("[SYNC]")` and strips any hex IDs before copying to
    clipboard.
11. Add a pre-sync "Dry-run preview" option before first sync on a second device.
    Priority 72% (High value) [Security]. What: add a read-only "Preview incoming
    changes" button that decrypts remote record headers in memory and shows how many
    playlists, videos, and settings will be added or merged before writing anything
    locally. Why: gives hesitant users 100% confidence when pairing a second browser
    with an existing library for the first time. How: reuse `pullAll` +
    `decryptRecord` in a read-only helper without calling adapter `save*` methods,
    and render the diff summary inside `SyncReportModal.svelte`.
12. Split `Sync.svelte` orchestration state into `sync-controller.svelte.ts` to drop
    `Sync.svelte` under 350 lines. Priority 66% (Nice to have) [Best practices].
    What: move the reactive sync state, permission helpers, and polling timers out
    of the 490-line `Sync.svelte` view into a dedicated Svelte 5 rune controller
    module (`sync-controller.svelte.ts`) and remove `Sync.svelte` from the legacy
    `verify-file-size.js` allowlist. Why: keeps the view declarative, makes
    controller state unit-testable without mounting DOM components, and pays down
    another allowlisted legacy file. How: extract state + action methods into a
    factory class/function under `src/services/sync/`, keep both files ≤ 300 lines,
    and delete `Sync.svelte` from `legacyAllowlist`.
13. Add a one-click "Copy Sync Report" button inside `SyncReportModal.svelte`.
    Priority 48% (Nice to have) [Professionalism]. What: add a "Copy summary" action
    in the Sync Status Report dialog footer that copies the plain-text category
    table, duration, and status (with zero keys or sensitive IDs) to the clipboard.
    Why: makes sharing bug reports or verifying multi-device test runs effortless.
    How: format `report.rows` + `report.summary` into a short markdown/text block
    and pass it to `navigator.clipboard.writeText` with a confirmation toast.
14. Add optional passphrase-encrypted JSON export for local safety snapshots.
    Priority 76% (High value) [Security]. What: offer an optional password prompt
    when downloading a safety snapshot JSON so the exported file on disk is
    encrypted with PBKDF2 + AES-256-GCM. Why: protects exported playlist and watch
    history files if a user saves them to a shared downloads folder or unencrypted
    cloud drive. How: derive an AES-GCM key via WebCrypto `PBKDF2` (600,000
    iterations) over a random 16-byte salt and wrap `serializeSafetyBackupJson` in
    an encrypted envelope.
15. Add a schema version health check RPC (`sync_info`) to `sync-relay-v2.sql`.
    Priority 63% (Nice to have) [Best practices]. What: add a lightweight read-only
    `public.sync_info()` SQL function returning `{ schema_version: 2, migrations:
[2, 3] }` so `Test connection` on a self-hosted Supabase project can verify not
    just `sync_claim` existence, but also whether hardening migrations were applied.
    Why: prevents subtle rate-limit or role-permission mismatches on older
    user-hosted Supabase databases. How: add `sync_info()` in a new migration under
    `docs/migrations/` and call it optionally inside `verifyRelayConnection`.
    28: Move `yph_sync_safety_backups` payloads to IndexedDB with `gzip` `CompressionStream`.
    Priority 54% (Nice to have) [Best practices]. What: compress rolling safety
    snapshots using the browser's built-in `CompressionStream("gzip")` API and store
    them in IndexedDB instead of `storage.local`. Why: reduces local storage
    footprint by ~80% for power users with hundreds of playlists and thousands of
    watch-history entries. How: pipe `serializeSafetyBackupJson` through
    `new CompressionStream("gzip")` and store the `Uint8Array` in an IndexedDB
    object store with automatic fallback to `storage.local` in unit tests.
16. Show a live "Background sync worker: Ready" health indicator in `#/sync` diagnostics.
    Priority 65% (Nice to have) [Professionalism]. What: ping `{ cmd: "sync-status" }`
    when opening `#/sync` and display whether the background sync worker answered
    directly or whether `#/sync` is using the in-page fallback. Why: makes background
    worker or event-page startup issues immediately transparent to users and
    developers without opening `about:debugging`. How: record whether
    `runtime.sendMessage({ cmd: "sync-status" })` returned a non-undefined status in
    `Sync.svelte` and render a compact status badge in the Sync activity card header.
17. Format connected device names ("Firefox · Linux", "Chrome · Linux") in `SyncCounters.svelte`.
    Priority 46% (Nice to have) [Professionalism]. What: turn the already-synced
    `DeviceRecord.userAgent` and `platform` metadata into readable browser/OS labels
    in a tooltip or inline list next to `"2 devices connected"`. Why: lets users
    confirm at a glance that both Firefox and Chrome are paired to the same Sync Key
    space instead of seeing only a raw count. How: add a pure `formatDeviceLabel`
    helper in `src/services/sync/` and pass the formatted labels from `Sync.svelte`
    into `SyncCounters.svelte`.
18. Add configurable debounce delay (`3s`, `15s`, `60s`) for "Sync automatically after local edits".
    Priority 69% (Nice to have) [Professionalism]. What: let power users who reorder
    or curate playlists heavily choose a `15s` or `60s` batching window instead of
    the fixed `3s` post-edit delay. Why: coalesces rapid multi-video drag-and-drop
    edits into a single encrypted relay push, saving bandwidth and relay rate-limit
    tokens. How: add `autoSyncDebounceSeconds?: number` (`3 | 15 | 60`, default `3`)
    to `SyncConfig` and read it when scheduling `debounceTimer` in
    `sync-engine-registration.ts`.
19. Add a temporary "Snooze automatic sync for 1 hour" quick action in the header `SyncStatusIndicator`.
    Priority 62% (Nice to have) [Professionalism]. What: let users temporarily pause
    background sync for 1 hour during bulk playlist imports or cleanup without
    losing their saved `Sync Frequency` schedule. Why: avoids partial mid-cleanup
    pushes without forcing users to switch to `Manual only` and remember to turn
    their schedule back on later. How: store `snoozeUntil?: number` in `SyncConfig`,
    skip automatic runs while `Date.now() < snoozeUntil`, and arm a one-shot
    `browser.alarms` wakeup at `snoozeUntil`.
20. Add Haptic Feedback on Successful QR Code Scan — Priority 76% (High value) [Professionalism]
    What: Trigger a gentle device vibration (`navigator.vibrate?.([40, 60, 40])`) the instant a valid sync key QR code is recognized.
    Why: Gives immediate physical confirmation on mobile devices so users know their scan succeeded without looking away from their target screen.
    How: Call `navigator.vibrate?.([40, 60, 40])` inside `handleKeyScanned` in `SyncQrModal.svelte` guarded by feature-detection.
21. Add Auto-Hyphenation and Space-Stripping Paste Filter in `SyncKeyOnboarding.svelte` — Priority 73% (High value) [Best practices]
    What: Automatically strip whitespace, newlines, and trailing characters, and auto-insert hyphens every 4 Crockford characters if the user pastes an unformatted key.
    Why: Eliminates invalid key format errors caused by accidental spaces or mobile copy-paste artifacts.
    How: Sanitize paste inputs with regex `replace(/[^a-zA-Z0-9]/g, '')` and reformat with chunking in the paste handler before validation.
22. High-Contrast Inverted Mode for Dark-Theme QR Display — Priority 68% (Nice to have) [Accessibility]
    What: Ensure the QR code modal provides an explicit white quiet-zone padding margin and option for inverted dark preview so older phone camera sensors focus cleanly in dark rooms.
    Why: Some low-light mobile cameras struggle to focus on pure black-on-white SVG squares against dark browser backgrounds.
    How: Add 16px solid white background padding (`border-radius: 8px`) around the SVG container in `SyncQrModal.svelte`.
23. Add Rear vs Front Camera Selector Dropdown for Devices with Multiple Sensors — Priority 64% (Nice to have) [Best practices]
    What: Allow users on multi-camera devices (like tablets or phones with ultra-wide vs main rear lenses) to pick their preferred sensor if `facingMode: { ideal: "environment" }` selects an undesirable lens.
    Why: Avoids blurry focus when devices default to macro or ultra-wide lenses instead of the standard autofocus rear camera.
    How: Query `navigator.mediaDevices.enumerateDevices()`, filter for `videoinput`, and display a camera select dropdown if more than 1 camera exists.

### Post-Implementation Suggestions

_Added 2026-11-29 after the `chore/realign-next-1.4` cleanup. All: Status ⏳ Unimplemented._

50. Bump Playwright by hand across all trees on a schedule — Priority 70% (High value) [Best practices]
    What: a monthly manual PR that moves `playwright` and `@playwright/test` together in root and portal.
    Why: Dependabot now ignores Playwright, so nothing else will keep it current or patched.
    How: `npm i -D playwright@X @playwright/test@X` in root, `npm i -D @playwright/test@X` in `apps/web-portal`, run `npm run check`.
    Reason deferred: no Playwright update pending today.
51. Burn down the 69 lint warnings, then enforce `--max-warnings 0` — Priority 45% (Nice to have) [Professionalism]
    What: clean the unused variables and console calls ESLint flags, then make new warnings fail.
    Why: real problems hide in a long list of tolerated warnings.
    How: `npm run lint:fix`, fix the rest by hand, add `--max-warnings 0` to the `lint` script.
    Reason deferred: touches many files; better as its own focused PR.
52. Give `packages/build-tools` an explicit module type — Priority 40% (Nice to have) [Best practices]
    What: rename the ESM-only `agent-lock.js` to `agent-lock.mjs` (and update references).
    Why: removes the "MODULE_TYPELESS_PACKAGE_JSON" warning and the reparse cost on every lock call.
    How: `git mv`, update AGENTS.md / `.ai-sync` references, run the lock commands once.
    Reason deferred: AGENTS.md is owner-approval-gated and references the old name in many places.
53. Delete stale local branches after inspection — Priority 30% (Optional) [Professionalism]
    What: review `chore/fix-dependabot-vulns`, `feat/v1.4-android-tv-support` and `revert/v1.4.0-release` (one unmerged commit each), then delete them.
    Why: leftover branches confuse later agents about what is current.
    How: `git log next..<branch>`; keep anything unique on `feat/android-tv-companion`; then `git branch -d`/`-D` with owner OK.
    Reason deferred: deletion needs owner confirmation per branch.
54. Move GitHub Actions off Node 20 — Priority 70% (High value) [Best practices]
    What: bump `actions/checkout` and `actions/setup-node` from v4 to the current major, and let Dependabot track the `github-actions` ecosystem.
    Why: every CI run already warns that Node 20 actions are deprecated and forced onto Node 24; when GitHub removes the shim, CI breaks.
    How: update the `uses:` lines in `.github/workflows/*.yml`, add a `package-ecosystem: github-actions` entry to `.github/dependabot.yml`, run CI.
    Status: ⏳ Unimplemented. Reason deferred: separate from this PR's scope; awaiting owner prioritisation.
55. Fail CI on forced peer-dependency overrides in the portal — Priority 55% (Nice to have) [Best practices]
    What: make the portal install fail when npm has to override a peer range (as TypeScript 7 did in #130).
    Why: #130 passed every check even though `typescript-eslint` does not support TypeScript 7; a broken toolchain looked green.
    How: run `npm ci --strict-peer-deps` for `apps/web-portal` in CI (or grep the install log for `ERESOLVE overriding`), then fix any existing conflicts it exposes.
    Status: ⏳ Unimplemented. Reason deferred: may expose existing peer conflicts that need their own fixes.

_Added 2026-12-25 after finalizing the store publishing automation docs. All: Status ⏳ Unimplemented._

57. Move the nine store credentials into `store-release` environment secrets — Priority 78% (High value) [Security]
    What: copy the repository secrets into the `store-release` environment, verify the dry run still passes, then delete the repository-level copies.
    Why: repository secrets are readable by every workflow job in the repo; environment secrets are only exposed to the approval-gated `publish-stores` job that declares `environment: store-release` and matches its branch/tag policy.
    How: re-enter each value under Settings → Environments → `store-release`, approve a dry run, then delete the duplicate repository secrets. Reason deferred: GitHub never reveals saved secret values, so the owner must re-enter them; the workflow already works with repository secrets today.

58. Add a read-only store credential verification mode — Priority 70% (High value) [Best practices]
    What: add a script/mode that exchanges the Chrome refresh token for an access token, verifies the Edge API key with a read-only call, and exits without uploading or submitting.
    Why: the dry run exits before any credential check, so an expired Edge key or a 7-day Chrome token only surfaces on a real release.
    How: add `--verify-credentials` handling to `publish-chrome.js` / `publish-edge.js` using read-only store endpoints, expose it as a `verify_credentials` workflow input, and document it in `docs/RELEASING.md`. Reason deferred: needs careful read-only API endpoint validation and is not required to ship the current automation.

59. Add a per-store job summary to `publish-stores` — Priority 62% (Nice to have) [Professionalism]
    What: write a small Markdown table to `$GITHUB_STEP_SUMMARY` showing whether Edge, Chrome and Firefox each succeeded, failed or were skipped.
    Why: `continue-on-error` keeps each store independent, but the current run page only shows green steps and logs unless you open each step; a summary makes a partial failure obvious.
    How: add a final `if: always()` step in the `publish-stores` job that maps `steps.publish-edge.outcome`, `steps.publish-chrome.outcome` and `steps.publish-firefox.outcome` into a summary table. Reason deferred: quality-of-life improvement outside this docs PR.

60. Guard `publish-stores` with a concurrency group — Priority 60% (Nice to have) [Best practices]
    What: add `concurrency: { group: store-publish-${{ github.ref }}, cancel-in-progress: false }` to the publishing job.
    Why: two runs from the same tag should not submit the same version twice; queued runs avoid racing package uploads.
    How: add the `concurrency` block under `publish-stores` in `.github/workflows/release.yml` and verify a dry run still behaves. Reason deferred: better tested alongside another workflow change.

61. Store the public store IDs as GitHub variables instead of secrets — Priority 42% (Optional) [Professionalism]
    What: move `EDGE_PRODUCT_ID` and `CWS_EXTENSION_ID` to repository/environment variables (`vars`) and reference them with a secret fallback.
    Why: these IDs are public constants already documented in the repo; keeping them in secrets hides them from read-only checks and adds unnecessary secret-management noise.
    How: add `EDGE_PRODUCT_ID` and `CWS_EXTENSION_ID` as Actions variables, update `release.yml` to use `vars.* || secrets.*`, then remove the secret copies after a green dry run. Reason deferred: current workflow already works and this is cosmetic cleanup.

62. Stop `EDGE_STORE_SUBMISSION.md` identity table from going stale — Priority 38% (Optional) [Professionalism]
    What: replace the static "Version 1.2.0" row in the Partner Center identity table with a note that it records the first published listing, plus a link to the live store page.
    Why: the table will drift with every release even though the Store ID, CRX ID and Product ID stay constant.
    How: edit the table in `docs/EDGE_STORE_SUBMISSION.md` to label the version as the first published version and point readers to the store listing or latest release notes. Reason deferred: documentation polish outside the current release-automation scope.

_Added 2026-12-26 after Vercel usage audit and static CDN caching optimization. All: Status ⏳ Unimplemented._

### Post-Implementation Suggestions

63. Restore `GITHUB_TOKEN` in Vercel production env vars for `iypm` — Priority 88% (High value) [Best practices]
    What: add a read-only fine-grained GitHub token as a Secret `GITHUB_TOKEN` on the Vercel `iypm` project (`vercel env ls` currently shows zero env vars configured).
    Why: without it, `/api/releases` and `/api/firefox-beta-updates` fall back to GitHub's shared-IP 60 req/hr unauthenticated rate limit and can serve degraded fallbacks under traffic bursts.
    How: create a fine-grained read-only token scoped to this repository and run `vercel env add GITHUB_TOKEN production` in `apps/web-portal`.
    Status: ⏳ Unimplemented. Reason deferred: requires owner-created GitHub PAT and production Vercel secret entry.

64. Add an automated static-route guard for portal `/` in `npm run check` — Priority 82% (High value) [Best practices]
    What: add a build-time check verifying `apps/web-portal/src/app/layout.tsx` and `page.tsx` do not import dynamic request APIs (`cookies`, `headers`) that opt `/` out of static CDN prerendering.
    Why: a single `await cookies()` in `RootLayout` silently reverts `/` from 100% CDN-cached HTML back to 2.5s dynamic serverless invocations on every user and bot hit.
    How: add a small check in `packages/build-tools/` (or extend `verify-vercel-config.js`) asserting no `next/headers` usage in `layout.tsx`/`page.tsx` and wire it into `npm run check`.
    Status: ⏳ Unimplemented. Reason deferred: kept out of this PR to keep scope focused on the portal runtime fix.

65. Add a hash-based `Content-Security-Policy` header for `apps/web-portal` — Priority 74% (High value) [Security]
    What: configure a strict `Content-Security-Policy` header in `apps/web-portal/next.config.ts` using SHA-256 hashes for the static inline init and JSON-LD scripts rather than per-request nonces.
    Why: strengthens XSS protection on the public site while preserving 100% static CDN caching (per-request nonces require dynamic middleware + SSR).
    How: compute SHA-256 hashes for the two static inline script payloads, add `Content-Security-Policy` to `next.config.ts` `headers()`, and verify in Playwright that zero CSP violations occur.
    Status: ⏳ Unimplemented. Reason deferred: requires validating third-party script domains for Vercel Analytics and Speed Insights in production.

66. Add a Playwright reload persistence test for portal theme and RTL locale — Priority 68% (Nice to have) [Best practices]
    What: extend `packages/build-tools/verify-portal.js` to select Dark mode and Arabic (`ar`), reload `/`, and assert `data-theme="dark"`, `dir="rtl"`, and zero React hydration console warnings.
    Why: verifies the static pre-paint script and `useSyncExternalStore` handoff stays flash-free and hydration-clean across Next.js and React upgrades.
    How: add a test step in `verify-portal.js` capturing `page.on("console")` errors/warnings while toggling theme/locale and reloading.
    Status: ⏳ Unimplemented. Reason deferred: separate verification-harness enhancement outside this fix.

67. Add a Vercel Firewall rate-limit rule on `/api/*` and audit unused team projects — Priority 52% (Nice to have) [Professionalism]
    What: configure a Vercel Firewall rate-limit rule for `/api/releases` and `/api/sync`, and review whether CLI-created `deepsec-huh7` is still needed.
    Why: 186 DDoS mitigation events hit `iypm` in 12 hours; explicit API rate limits prevent origin bursts from eating Hobby quotas.
    How: add a rate-limit rule under Vercel Project → Firewall → Rules for `/api/*`, and remove `deepsec-huh7` if it was a temporary test.
    Status: ⏳ Unimplemented. Reason deferred: dashboard/account-level configuration requiring owner approval.
