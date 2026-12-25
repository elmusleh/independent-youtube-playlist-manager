# Session Note: Store Release Automation Docs

- **Date:** 2026-12-25
- **Branch:** `docs/release-automation-docs` (off `next` @ `05240f1`)
- **Commit:** `301e6fe` — `docs(release): finalize store publishing automation runbook`
- **Skills used:** none needed (doc-only reconciliation against repository state).

## Completed

- Verified all nine store credentials exist as repository secrets (`EDGE_PRODUCT_ID`, `EDGE_CLIENT_ID`, `EDGE_API_KEY`, `CWS_EXTENSION_ID`, `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, `CWS_REFRESH_TOKEN`, `AMO_API_KEY`, `AMO_API_SECRET`).
- Verified the dry-run workflow passed: `workflow_dispatch` on `next` with `stores=edge,chrome`, `dry_run=true` (run `51689358283`), after approving `store-release`.
- Updated `docs/RELEASING.md`, `docs/EDGE_STORE_SUBMISSION.md`, `docs/TODO_RELEASE_AUTOMATION.md`, `docs/INDEX.md`, `README.md` and `CHANGELOG.md` to document the automated store submission flow, current secret placement (GitHub remote repository secrets; no local `.env` needed) and agent handoff rules.
- Added `docs/TODO_RELEASE_AUTOMATION.md` §6 agent handoff: secret names/location, do-not-print/commit rule, dry-run boundaries, tag-only release rule, version/expiry constraints.

## Verification

- `npm run check` (Node 24 / npm 11): PASS.
- `npm run build`: PASS.
- Remaining: first real `v*` tag submission is still pending; approve `store-release` and inspect each store step log.
