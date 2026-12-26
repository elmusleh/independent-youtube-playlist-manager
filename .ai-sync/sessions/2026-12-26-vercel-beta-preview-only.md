# Session — 2026-12-26 — On-Demand Vercel Beta Preview Policy

- **Worktree:** `/home/steve/dev/iypm-worktrees/vercel-beta-preview`
- **Branch:** `chore/vercel-beta-preview-only` (off GitHub `next` @ `7c71e3e`)
- **Base target:** `next`
- **Skills used:** `deployments-cicd` (`/home/steve/.gemini/config/plugins/vercel-plugin/skills/deployments-cicd/SKILL.md`), `domains` (`/home/steve/.gemini/config/plugins/vercel-plugin/skills/domains/SKILL.md`)

## Summary of Changes

1. **Branch deployment policy & preview-safe `ignoreCommand`** (`apps/web-portal/vercel.json`):
   - Added `"$schema": "https://openapi.vercel.sh/vercel.json"` and `"git": { "deploymentEnabled": { "**": false, "main": true, "release/*": true } }` so feature/fix/chore/Dependabot branches and routine pushes to `next` no longer trigger Vercel previews or failure emails, while `main` keeps auto-deploying Production and `release/*` keeps satisfying `main`'s required `Vercel` status check.
   - Updated `ignoreCommand` to `[ "$VERCEL_ENV" = "preview" ] && exit 1 || git diff --quiet HEAD^ HEAD -- .` so extension-only commits on `main` still skip unnecessary Production rebuilds while triggered Beta (`next`) and `release/*` previews always build cleanly.

2. **On-demand Vercel Beta Preview trigger** (`.github/workflows/beta-release.yml`):
   - Added optional `workflow_dispatch` boolean input `deploy_portal` (default `true`).
   - Added a step after prerelease publication/cleanup to `POST` to the scoped `VERCEL_BETA_DEPLOY_HOOK` repository secret (validating the `https://api.vercel.com/v1/integrations/deploy/*` URL prefix without printing the secret, checking the returned Vercel `job.id`, and writing the fixed Beta URL `https://iypm-git-next-elmuslehs-projects.vercel.app` to `$GITHUB_STEP_SUMMARY` and the prerelease body).

3. **Vercel config guard & unit tests** (`packages/build-tools/verify-vercel-config.js`, `packages/build-tools/verify-vercel-config.test.js`):
   - Extended `verify-vercel-config.js` to validate command string lengths (`<= 256`) and `git.deploymentEnabled` schema/safety (rejecting `"**": false` without `"main": true`).
   - Added 5 Vitest unit tests covering guard validation, `apps/web-portal/vercel.json`, and `.github/workflows/beta-release.yml` wiring.

4. **Documentation** (`docs/DEPLOYMENT.md`, `docs/RELEASING.md`):
   - Documented the fixed Production (`https://iypm.mawqiei.net/`) and Beta Preview (`https://iypm-git-next-elmuslehs-projects.vercel.app/`) URLs, branch deployment policy, `ignoreCommand` preview vs production split, `VERCEL_BETA_DEPLOY_HOOK` secret rotation, and `main`'s required `Vercel` check.

5. **Live Vercel & GitHub secret wiring**:
   - Created scoped Vercel Deploy Hook `beta-release` targeting branch `next` on project `iypm` and piped its URL directly into GitHub Actions repository secret `VERCEL_BETA_DEPLOY_HOOK` without logging or committing the secret value.

## Verification

- `npm run check` (Node `v24.18.0` / npm `11.16.0`): PASS (108/108 test files, 930/930 tests, ESLint, Prettier, contracts, file-size, `svelte-check`, CSS bundle, theme tokens, Vercel config guard, lockfiles, release artifacts, manifest integrity).
- `npm run build`: PASS (Chrome, Firefox, Edge + 52 reachable runtime modules + all bundle budgets).
- Validated `apps/web-portal/vercel.json` against live `https://openapi.vercel.sh/vercel.json` schema and empirically verified `ignoreCommand` exit codes under POSIX `/bin/sh` (`VERCEL_ENV=preview` -> exit `1`; `VERCEL_ENV=production` on non-portal commit -> exit `0`; `VERCEL_ENV=production` on portal commit `bf58f04` -> exit `1`).
