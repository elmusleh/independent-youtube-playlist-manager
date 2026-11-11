# TODO: Automate Store Publishing

Goal: pushing a `v*` tag builds, packages and **submits** to Edge, Chrome and Firefox
(stores still review each release; automation only removes manual upload).
Today `.github/workflows/release.yml` builds ZIPs and creates the GitHub Release;
only `npm run publish:firefox` exists for stores.

## 1. Collect credentials (owner action)

Store them as GitHub repo secrets (Settings → Secrets and variables → Actions). Never commit them.

| Store   | Secrets                                                                                                            | Where to get them                                                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Edge    | `EDGE_PRODUCT_ID` (`20f9b17d-73e7-45f8-8692-796867b7ec80`), `EDGE_CLIENT_ID`, `EDGE_API_KEY`                       | Partner Center → Publish API → Create API credentials. Keys expire (~72 days): renew regularly. |
| Chrome  | `CWS_EXTENSION_ID` (`dapjjdcnolpmfcnobilphjfpkmmokgid`), `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN` | Google Cloud OAuth client with Chrome Web Store API enabled; one-time refresh token.            |
| Firefox | `AMO_API_KEY`, `AMO_API_SECRET` (same names as `publish:firefox`)                                                  | addons.mozilla.org → Developer Hub → API keys (may already exist for `publish:firefox`).        |

- [ ] Edge credentials created and added
- [ ] Chrome credentials created and added
- [ ] Firefox keys confirmed/added
- [x] Create GitHub environment `store-release` with required reviewer (done; see `docs/RELEASING.md` → Store publishing automation for secret steps)

## 2. Implement (agent task)

- [x] Add `publish:edge` and `publish:chrome` scripts in `packages/build-tools/` (or use
      `publish-browser-extension` / `chrome-webstore-upload` / Edge Publish API).
- [x] Add a `publish-stores` job to `release.yml`: `needs: package-extensions`, tag pushes only,
      `environment: store-release`, downloads ZIP artifacts, runs each publish script.
- [x] Make each store step independent (`continue-on-error` + summary) so one failure doesn't block others.
- [x] Add a `workflow_dispatch` input to publish a single store / dry-run.
- [ ] Update `docs/RELEASING.md` and `docs/EDGE_STORE_SUBMISSION.md` (still describes pending submission).
- [ ] Add CHANGELOG entry; test with a beta tag / dry run first.

## 3. Notes

- Edge keeps one package per version; version must be higher than the published one.
- Edge portal URL is already set as default in `apps/web-portal/src/app/page.tsx`.

## 4. Status

Workflow built (`publish-stores` job in `release.yml`, `npm run publish:edge|chrome`). Remaining:

- [ ] Add the secrets and `store-release` environment (section 1).
- [ ] Run `workflow_dispatch` with `stores=edge,chrome` and `dry_run=true`, then a real run.
- [ ] Update `docs/RELEASING.md` / `docs/EDGE_STORE_SUBMISSION.md` after first successful run.
