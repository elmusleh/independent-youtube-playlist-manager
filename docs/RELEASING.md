# Releasing

How to cut a version of IYPM. Follow this every time; the cost of skipping a step is
usually a store submission that has to be withdrawn or a release page that contradicts
the changelog.

`CHANGELOG.md` is the single source of truth for what changed. The in-app Release Notes
modal is generated from it — never edit the modal by hand.

## 1. Decide the version

Semantic versioning, tagged `vX.Y.Z`:

| Change                                                                 | Version                                                 |
| ---------------------------------------------------------------------- | ------------------------------------------------------- |
| Breaking data or UI behaviour (e.g. the Svelte `@import` ban in 1.2.0) | minor/major bump + a **BREAKING** line in the changelog |
| New user-visible feature                                               | minor bump                                              |
| Fixes only                                                             | patch bump                                              |

## 2. Bump the version everywhere

`apps/browser-extension/manifest.chrome.json` is canonical; the script propagates it to
`package.json`, `manifest.firefox.json` and the portal. The Edge manifest is generated at
build time.

```bash
node packages/build-tools/sync-version.mjs --set 1.2.0
node packages/build-tools/sync-version.mjs          # verify everything agrees
```

CI also enforces version sync in the _Extension CI_ job.

## 3. Write the changelog, then regenerate the notes

Add a `## [X.Y.Z] - YYYY-MM-DD` section with `### Added` / `### Changed` / `### Fixed`
under `[Unreleased]`. Write for users, then add the detail underneath if it matters.

```bash
npm run release-notes        # regenerates src/generated/release-notes.ts
```

`npm run check` fails if the generated file is stale, so this cannot be forgotten
silently.

## 4. Update the docs that carry the version

- `docs/RELEASE_X.Y.Z.md` — a short page in the style of `RELEASE_1.1.1.md`: what the
  release is, highlights, store status.
- `README.md` — the **Current Status** block (version, store review state, test counts).
- `HANDOFF.md` — what shipped and what is next.

## 5. Prepare the release branch off `next`

`verify-release-guard.js` (run inside `npm run check`) intentionally blocks any PR into `next` from adding a dated `## [X.Y.Z] - YYYY-MM-DD` section to `CHANGELOG.md`. Only a release PR targeting `main` may date a release section.

Once all features and fixes are merged and green on `next`, create a dedicated release branch off `origin/next`:

```bash
git fetch --prune --all
git switch -c release/v1.4.0 origin/next
node packages/build-tools/sync-version.mjs --set 1.4.0
# Rename ## [Unreleased] -> ## [1.4.0] - YYYY-MM-DD in CHANGELOG.md and add a fresh ## [Unreleased] above it
npm run release-notes
# Write docs/RELEASE_1.4.0.md and update README.md Current Status + .ai-sync/HANDOFF.md
RELEASE_GUARD_BASE=main npm run check && npm run pack && npm run test:extension && npm run test:visual
git commit -am "chore(release): prepare v1.4.0 release"
git push -u origin release/v1.4.0
```

> **Theme & color gate (required before every release):** `npm run check` runs
> `verify-theme-tokens.js` (blocks undefined CSS variables and unannotated hardcoded light
> surfaces), and `npm run test:extension` / `npm run test:theme` runs
> `verify-theme-contrast.js` across every route and the popup in both **light** and **dark**
> modes. Do not cut or publish a release if either check fails.

Requirements on `next`: the three CI checks (Quality & Security, Extension CI, Web & Extension E2E) plus every review thread resolved. Requirements on `main`: those three CI checks **plus** `Vercel` (satisfied automatically by `"release/*": true` in `apps/web-portal/vercel.json`). `strict` is off, so no rebase.

## 6. Release PR: `release/vX.Y.Z` → `main`

This is the moment `main` moves. Open the release PR targeting `main`, let every check go green, then **squash-merge** it — `main` takes exactly one commit per release.

```bash
node packages/build-tools/gen-release-notes.mjs --release-body v1.4.0 --out /tmp/release-notes-1.4.0.md
gh pr create --base main --head release/v1.4.0 --title "release: v1.4.0" --body-file /tmp/release-notes-1.4.0.md
gh pr merge --squash --delete-branch
```

Then tag that squash commit on `main` and push the tag:

```bash
git switch main && git pull --ff-only
git tag -a v1.4.0 -m "Release 1.4.0"
git push origin v1.4.0
```

The tag is pushed, never created on the `next` head — the workflow builds whatever the
tag points at.

## 6b. Sync `main` back into `next`

Do this immediately after every release, or the next release PR will re-show shipped work.

```bash
git switch next && git pull --ff-only
git merge origin/main          # empty merge commit: it only moves the merge-base
git push
```

Squash merges mean `next` and `main` hold the same content but share no commits after a
release, so GitHub's merge-base is stale and the next `next → main` diff includes
already-released changes. The empty merge commit fixes the comparison.

This is the **only** direct push allowed on `next`. It has to be one: the change is a
merge commit, so a PR cannot carry it (the diff is empty). That is why `next` runs
without `enforce_admins` while `main` runs with it.

## 7. Let the release workflow do the rest

`.github/workflows/release.yml` triggers on `v*` and:

1. syncs versions from the tag,
2. runs `npm run check`,
3. packages Chrome, Firefox and Edge ZIPs (`npm run pack`),
4. verifies the built extension loads (`npm run test:extension`),
5. uploads the ZIPs as artifacts,
6. creates the GitHub Release with the **changelog section for that tag** as its body
   and the ZIPs attached,
7. after the `store-release` environment is approved, submits the packaged ZIPs to
   Edge, Chrome and Firefox (`publish-stores`; see _Store publishing automation_ below).

## Store publishing automation

The `publish-stores` job in `.github/workflows/release.yml` submits the packaged ZIPs to
Edge, Chrome and Firefox after the release is built. It is gated by the **`store-release`**
GitHub environment, so nothing is submitted until the reviewer approves the run.

**Already configured:** environment `store-release`, required reviewer `elmusleh`,
deployment limited to tags `v*` and branch `next`. To verify or change: repo → Settings →
Environments → `store-release`.

The nine store credentials are currently configured as **repository secrets**, which the
approval-gated job can read. Moving them to `store-release` environment secrets is
optional tightening (if a name exists in both places, the environment secret wins). CI
reads all credentials from GitHub remote secrets — never in the repo and not needed in a
local `.env`; local `.env` is only an optional convenience for running `publish:firefox.js`
by hand. Secret values are write-only: `gh secret list` shows names only, so agents must
never print, commit, or ask the owner to paste them.

### Secrets to add

Repo → Settings → Secrets and variables → Actions → **Environment secrets** (select
`store-release`) or **Repository secrets** → New secret. Never commit these.

| Store   | Secret                               | How to get it                                                                                                                       |
| ------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Edge    | `EDGE_PRODUCT_ID`                    | `20f9b17d-73e7-45f8-8692-796867b7ec80`                                                                                              |
| Edge    | `EDGE_CLIENT_ID`, `EDGE_API_KEY`     | Partner Center → Microsoft Edge → Publish API → _Enable the new experience_ → **Create API credentials**. Keys expire ~72 days.     |
| Chrome  | `CWS_EXTENSION_ID`                   | `dapjjdcnolpmfcnobilphjfpkmmokgid`                                                                                                  |
| Chrome  | `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET` | Google Cloud Console → enable **Chrome Web Store API** → Credentials → OAuth client ID (Desktop app).                               |
| Chrome  | `CWS_REFRESH_TOKEN`                  | Authorize the OAuth client once with scope `https://www.googleapis.com/auth/chromewebstore`, exchange the code for a refresh token. |
| Firefox | `AMO_API_KEY`, `AMO_API_SECRET`      | addons.mozilla.org → Developer Hub → Manage API Keys.                                                                               |

### Using it

1. **Dry run:** Actions → _Extension Release & Packaging_ → Run workflow, `stores=edge,chrome`,
   `dry_run=true` (default). Approve the `store-release` prompt. The dry run exits before
   any store or credential check — it only verifies workflow wiring and artifact download.
   It passed on 2026-12-25 (run `51689358283`).
2. **Real release:** push a `v*` tag. After packaging, approve the `store-release` prompt;
   the three stores are submitted independently (one failure does not block the others).
   The tag version must be strictly higher than what each store currently serves. Do not
   run a non-dry `workflow_dispatch` on `next`: that would submit the unreleased
   development version.
3. Each store still reviews the submission (hours to days). Track status in each dashboard.
4. Edge API keys expire (~72 days): recreate them in Partner Center and update
   `EDGE_API_KEY`. Keep the Chrome OAuth app in **Production** so the refresh token does
   not expire after 7 days.

## Beta releases — testing `next` before an official release

`.github/workflows/beta-release.yml` runs **on demand only** and is fully independent of
the official release flow above. It builds `next` and cuts a public **GitHub
Prerelease** so builds can be tested before they ship. Start it from the Actions tab
(**Beta Release (next) → Run workflow**, branch `next`) or with:

```bash
gh workflow run beta-release.yml --ref next
```

It used to run on every push to `next`, which produced several betas (and release
e-mails) a day; PR checks in `ci.yml` still run on every push. Runs started from any
branch other than `next` are skipped, two requests close together run one after the
other, and only the **newest 3 beta prereleases** are kept (older beta releases and
their tags are deleted; official `v*` releases are never touched).

- **Version, derived and never committed.** The beta tag is `X.Y.Z-beta.N`, where
  `X.Y.Z` is the canonical version in `manifest.chrome.json` and `N` is the number of
  commits since the last **official** `v*` tag (beta tags are excluded so `N` keeps
  growing across successive betas instead of resetting). Inside the throwaway CI checkout only, the version is
  patched to the numeric build `X.Y.Z.N` (Chrome's manifest accepts numeric versions
  only) via `sync-version.mjs --set X.Y.Z.N`; nothing is committed, so `next` keeps its
  `x.y.z` version and never churns version files or lockfiles. `main` and the official
  release flow are untouched.
- **Assets.** The same `npm run pack` Chrome/Edge/Firefox ZIPs plus a source-code ZIP,
  attached to the prerelease and also kept as workflow artifacts for 30 days.
- **Beta Web Portal Preview.** Automatic Vercel previews on feature branches and routine
  `next` pushes are disabled in `apps/web-portal/vercel.json`. When `deploy_portal` is
  enabled (default `true`) and the `VERCEL_BETA_DEPLOY_HOOK` repository secret is set,
  `beta-release.yml` queues a Vercel build of `next` right after publishing the GitHub
  prerelease and updates the fixed Beta URL
  <https://iypm-git-next-elmuslehs-projects.vercel.app/> (pass `-f deploy_portal=false`
  if you want to cut an extension-only beta without redeploying the preview portal).
- **Promotion rule.** A beta manifest build `X.Y.Z.N` is numerically _higher_ than its
  base `X.Y.Z`. When you promote tested betas to an official release, ship the official
  at a strictly higher version (e.g. betas on `1.2.1.N` → release the official at
  `1.2.2` or later). Otherwise Chrome/Edge treat the official `1.2.1` as a downgrade and
  beta users will not receive it as an auto-update.

## 8. Verify the release

```bash
gh release view v1.2.0
gh run list --workflow release.yml --limit 1
```

Check: four assets (`chrome`, `firefox`, `edge`, `source-code`), the body matches the
changelog, and the workflow is green. A release with no assets is a broken release —
delete it (`gh release delete v1.2.0`) and re-push the tag after fixing the workflow.

## 9. Store submission

The `publish-stores` job submits the packaged ZIPs after the release build; approve the
`store-release` environment prompt. Each store step is independent, so inspect the Edge,
Chrome and Firefox logs. Stores still review each submission (hours to days), and the
version must be higher than what each store currently serves.

Manual upload is no longer required. For reference, the packages are:

- **Chrome** — `independent-youtube-playlist-manager-chrome.zip`
- **Edge** — `independent-youtube-playlist-manager-edge.zip` (first-submission guide:
  `docs/EDGE_STORE_SUBMISSION.md`)
- **Firefox** — `independent-youtube-playlist-manager-firefox.zip` (the version is also
  recorded in `docs/firefox-release-metadata.json`)

Then update the store status lines in `README.md` and `docs/RELEASE_X.Y.Z.md` once each
listing reflects the new version.

## Checklist

```
[ ] version decided and BREAKING noted if applicable
[ ] sync-version --set X.Y.Z
[ ] CHANGELOG: [Unreleased] renamed to [X.Y.Z] - date, fresh [Unreleased] added
[ ] npm run release-notes run (in-app notes regenerate)
[ ] docs/RELEASE_X.Y.Z.md written
[ ] README Current Status updated
[ ] HANDOFF updated
[ ] RELEASE_GUARD_BASE=main npm run check && npm run pack && npm run test:extension && npm run test:visual green
[ ] release PR release/vX.Y.Z -> main squash-merged with all checks passing
[ ] annotated tag vX.Y.Z pushed from main
[ ] release workflow green, 4 assets, body from changelog
[ ] main merged back into next (merge-base refreshed)
[ ] store-release approved, automated submissions checked, store status updated
```

## Known debt

- The Release Notes modal used to hold a hand-written history (30 sections, several
  from the 2020 upstream project, including a conflicting `[1.2.0]` entry). It now
  renders generated data, so that history is gone: the modal only shows versions present
  in `CHANGELOG.md`. Anything earlier lives in git history.
- The release workflow's ZIP names are fixed by `iypm.sh pack`; renaming them breaks the
  store guides and `docs/firefox-release-metadata.json`.
