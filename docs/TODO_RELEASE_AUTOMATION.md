# TODO: Automate Store Publishing

**Status (2026-12-25): implemented and ready.** All nine store credentials live in
**GitHub remote secrets** (Repository secrets under Settings → Secrets and variables →
Actions) — not in the repo and not in any local `.env`. Pushing a `v*` tag runs
`.github/workflows/release.yml`: `package-extensions` builds, tests and packages the
ZIPs, then `publish-stores` (gated by the `store-release` environment) runs
`publish-edge.js`, `publish-chrome.js` and `publish-firefox.js` to submit them. Stores
still review each release; automation removes only the manual upload. The first real
`v*` tag submission is still pending observation.

Pushing a `v*` tag builds, packages and **submits** to Edge, Chrome and Firefox
(stores still review each release; automation only removes manual upload).

## 1. Collect credentials (owner action)

Store them as GitHub repo secrets (Settings → Secrets and variables → Actions). Never commit them.

| Store   | Secrets                                                                                                            | Where to get them                                                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Edge    | `EDGE_PRODUCT_ID` (`20f9b17d-73e7-45f8-8692-796867b7ec80`), `EDGE_CLIENT_ID`, `EDGE_API_KEY`                       | Partner Center → Publish API → Create API credentials. Keys expire (~72 days): renew regularly. |
| Chrome  | `CWS_EXTENSION_ID` (`dapjjdcnolpmfcnobilphjfpkmmokgid`), `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN` | Google Cloud OAuth client with Chrome Web Store API enabled; one-time refresh token.            |
| Firefox | `AMO_API_KEY`, `AMO_API_SECRET` (same names as `publish:firefox`)                                                  | addons.mozilla.org → Developer Hub → API keys (may already exist for `publish:firefox`).        |

- [x] Edge credentials created and added (repository secrets, 2026-12-24)
- [x] Chrome credentials created and added, including `CWS_EXTENSION_ID` (verified present via `gh secret list` on 2026-12-25) and `CWS_REFRESH_TOKEN` (repository secrets)
- [x] Firefox keys confirmed/added (repository secrets)
- [x] Create GitHub environment `store-release` with required reviewer (done; see `docs/RELEASING.md` → Store publishing automation for secret steps)

## 2. Implement (agent task)

- [x] Add `publish:edge` and `publish:chrome` scripts in `packages/build-tools/` (or use
      `publish-browser-extension` / `chrome-webstore-upload` / Edge Publish API).
- [x] Add a `publish-stores` job to `release.yml`: `needs: package-extensions`, tag pushes only,
      `environment: store-release`, downloads ZIP artifacts, runs each publish script.
- [x] Make each store step independent (`continue-on-error` + summary) so one failure doesn't block others.
- [x] Add a `workflow_dispatch` input to publish a single store / dry-run.
- [x] Update `docs/RELEASING.md` and `docs/EDGE_STORE_SUBMISSION.md` (now describe the automated flow).
- [x] Add CHANGELOG entry; dry-run workflow verified on 2026-12-25 (run `51689358283`; first real `v*` tag submission still pending).

## 3. Notes

- Edge keeps one package per version; version must be higher than the published one.
- Edge portal URL is already set as default in `apps/web-portal/src/app/page.tsx`.

## 4. Status

Workflow built (`publish-stores` job in `release.yml`, `npm run publish:edge|chrome`).

- [x] Add the 9 secrets and the `store-release` environment (section 1) — configured as repository secrets on 2026-12-25; `store-release` environment exists with required reviewer and branch/tag policy.
- [x] Run `workflow_dispatch` with `stores=edge,chrome` and `dry_run=true` — passed 2026-12-25 (run `51689358283`).
- [x] Update `docs/RELEASING.md` / `docs/EDGE_STORE_SUBMISSION.md` to the automated flow.
- [ ] First real `v*` tag submission and approve the `store-release` prompt; inspect each store step log.

## 5. Secrets setup guide (completed 2026-12-25 — kept as reference)

Add all as **repository secrets** (current setup) or **environment secrets** on
`store-release` (recommended tightening) at
<https://github.com/elmusleh/independent-youtube-playlist-manager/settings/environments>
→ `store-release` → Add environment secret. 9 secrets total. All 9 are currently
configured as repository secrets and readable by the approval-gated job.

### Edge (3)

| Secret            | Value / where                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `EDGE_PRODUCT_ID` | `20f9b17d-73e7-45f8-8692-796867b7ec80`                                                                                                                 |
| `EDGE_CLIENT_ID`  | [Partner Center](https://partner.microsoft.com/dashboard/microsoftedge) → extension → Publish API → Enable the new experience → Create API credentials |
| `EDGE_API_KEY`    | Same page; shown once, copy immediately. Expires ~72 days; recreate then.                                                                              |

### Chrome (4)

| Secret                               | Value / where                                                                                                                                                        |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CWS_EXTENSION_ID`                   | `dapjjdcnolpmfcnobilphjfpkmmokgid`                                                                                                                                   |
| `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET` | [Google Cloud Console](https://console.cloud.google.com) → project → APIs & Services → enable **Chrome Web Store API** → Credentials → OAuth client ID (Desktop app) |
| `CWS_REFRESH_TOKEN`                  | Generate once (below)                                                                                                                                                |

Refresh token steps:

1. Configure the OAuth consent screen; add your account as test user and publish to
   Production (otherwise the token expires after 7 days).
2. Open in a browser (replace `CLIENT_ID`):
   `https://accounts.google.com/o/oauth2/auth?response_type=code&scope=https://www.googleapis.com/auth/chromewebstore&redirect_uri=urn:ietf:wg:oauth:2.0:oob&access_type=offline&client_id=CLIENT_ID`
3. Approve with the Google account that owns the Chrome listing; copy the code.
4. Exchange it:
   ```bash
   curl -s https://oauth2.googleapis.com/token \
     -d client_id=CLIENT_ID -d client_secret=CLIENT_SECRET \
     -d code=CODE -d grant_type=authorization_code \
     -d redirect_uri=urn:ietf:wg:oauth:2.0:oob
   ```
5. Copy `refresh_token` from the response.

> The `oob` redirect is being phased out for new OAuth clients. If step 2 errors, use a
> localhost redirect (`http://localhost`) and copy the `code` from the failed redirect URL.

### Firefox (2)

| Secret                          | Where                                                                                                                                                                |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AMO_API_KEY`, `AMO_API_SECRET` | [AMO API keys](https://addons.mozilla.org/developers/addon/api/key/) → Generate new credentials (key = "JWT issuer", secret = "JWT secret"); may be in local `.env`. |

### After adding (completed)

- [x] Run the workflow manually: stores=`edge,chrome`, `dry_run=true` — passed 2026-12-25 (run `51689358283`) and the `store-release` prompt was approved.
- [ ] On the next release, push a `v*` tag and approve the `store-release` prompt; check each store step's log.

## 6. Agent handoff — verified state (2026-12-25)

**Where the secrets are.** All nine store credentials are stored only in GitHub remote
**Repository secrets** (`Settings → Secrets and variables → Actions → Repository secrets`):
`EDGE_PRODUCT_ID`, `EDGE_CLIENT_ID`, `EDGE_API_KEY`, `CWS_EXTENSION_ID`,
`CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN`, `AMO_API_KEY`,
`AMO_API_SECRET`. The `store-release` environment exists with required reviewer
`elmusleh` and deployment policy allowing branch `next` and tags `v*`; it currently has
0 environment secrets (the job can read the repository secrets). Moving the nine values
to `store-release` environment secrets is optional hardening.

**Do not** ask the owner to paste credentials into chat or a file, print them, or commit
them. GitHub secret values are write-only: `gh secret list` shows names and timestamps
only. A local `.env` is not needed for the automated flow; the only local convenience is
optional `AMO_API_KEY` / `AMO_API_SECRET` for running `publish:firefox.js` by hand.

**How release automation runs.** Only an annotated `v*` tag on `main` is a real release:
`release.yml` builds and tests, creates the GitHub Release, then pauses at the
`publish-stores` job until the `store-release` environment is approved. On approval it
downloads the ZIP artifacts and submits Edge, Chrome and Firefox as independent
`continue-on-error` steps; inspect each step log and then update README/release store
status once the stores approve.

**Dry run.** `gh workflow run release.yml --ref next -f stores=edge,chrome -f dry_run=true`
then approve the `store-release` prompt (Actions UI or pending-deployments API). Dry run
exits before contacting any store and does not validate credentials. Verified on
2026-12-25: run `51689358283` passed. Never run a non-dry `workflow_dispatch` on `next`;
that would submit the unreleased development version (`1.4.0`) to stores.

**Release rules.** Version must be strictly higher than what every store currently
serves (Edge keeps one package per version). Follow `docs/RELEASING.md` for release prep
and owner approval. Edge API keys expire ~72 days — recreate and update `EDGE_API_KEY`.
Keep the Chrome OAuth consent screen in **Production** or `CWS_REFRESH_TOKEN` expires
after 7 days. First live automated submission is still pending; the dry run only proves
workflow wiring and artifact packaging.
