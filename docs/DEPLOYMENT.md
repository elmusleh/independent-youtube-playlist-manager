# Deployment (web portal)

The web portal lives in `apps/web-portal` and is deployed by Vercel as the project `iypm`:

| Environment      | Branch / Trigger                                                                                     | Fixed URL                                                                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Production**   | Auto-deployed on pushes/merges to `main`                                                             | <https://iypm.mawqiei.net/> (<https://iypm.vercel.app/> kept as a permanent `308` redirect alias for store links and Firefox Beta `.xpi` auto-updates) |
| **Beta Preview** | On-demand only via `.github/workflows/beta-release.yml` (`VERCEL_BETA_DEPLOY_HOOK` targeting `next`) | <https://iypm-git-next-elmuslehs-projects.vercel.app/>                                                                                                 |

## Where the project root is configured

In the Vercel dashboard, **not in the repository**:

> Project `iypm` → Settings → Build & Development Settings → **Root Directory** =
> `apps/web-portal`

That is the only supported way to point a monorepo project at a subdirectory.
`apps/web-portal/vercel.json` then supplies the build settings
(`buildCommand`, `outputDirectory`, `installCommand`, `ignoreCommand`) and Git deployment
rules (`git.deploymentEnabled`).

## Why there is no root `vercel.json`

There used to be one, containing `"rootDirectory": "apps/web-portal"`. `rootDirectory`
is a project setting, not a `vercel.json` property, and the project-config schema sets
`additionalProperties: false` — so every deployment failed before building anything:

```
The `vercel.json` schema validation failed with the following message:
should NOT have additional property `rootDirectory`
```

That error red-flagged every commit on `main` and every pull request. The file is gone
and `packages/build-tools/verify-vercel-config.js` (wired into `npm run check`) rejects
it if it comes back.

## Branch deployment policy & on-demand Beta Preview

Automatic Vercel previews on feature, fix, chore, Dependabot, and routine `next` pushes
are disabled in `apps/web-portal/vercel.json`:

```json
"git": {
  "deploymentEnabled": {
    "**": false,
    "main": true,
    "release/*": true
  }
}
```

- **`main` (`true`):** Production deploys automatically when a release PR merges.
- **`release/*` (`true`):** Official `release/vX.Y.Z → main` PRs still build a Vercel
  preview so `main`'s required `Vercel` status check stays green and validates the live
  Vercel build before shipping.
- **All other branches (`"**": false`), including `feat/*`, `fix/*`, and routine `next` pushes:**
  Vercel creates no preview deployment and sends no preview failure emails. PR build and
  E2E verification runs in GitHub Actions (`Web & Extension E2E Integration`).
- **Beta Preview (`next`) on demand:** Running **Actions → Beta Release (next) → Run
  workflow** (with `deploy_portal=true`, the default) posts to the scoped
  `VERCEL_BETA_DEPLOY_HOOK` repository secret after cutting the GitHub prerelease.
  Vercel builds `next` natively and updates the fixed branch URL
  <https://iypm-git-next-elmuslehs-projects.vercel.app/> (with automatic
  `X-Robots-Tag: noindex`).

### Managing the Beta Deploy Hook secret

The hook is scoped strictly to rebuilding the `next` branch of `iypm` (least privilege;
no broad `VERCEL_TOKEN` in GitHub Secrets). To create or rotate it:

```bash
# 1. Create a Deploy Hook targeting `next` (Vercel Dashboard → iypm → Settings → Git → Deploy Hooks, or CLI):
vercel deploy-hooks create beta-release --ref next --project iypm

# 2. Store the generated https://api.vercel.com/v1/integrations/deploy/... URL in GitHub Secrets:
gh secret set VERCEL_BETA_DEPLOY_HOOK
```

Never print or commit the Deploy Hook URL.

## Checking a deployment

```bash
gh run list --branch main --limit 5     # CI
vercel ls iypm                          # needs an authenticated CLI: vercel login
vercel inspect <deployment-url> --logs
```

`Vercel` is a required status check on **`main`** (satisfied by `"release/*": true`), and
is **not** required on `next` (where the three GitHub Actions CI jobs gate merges).

## Skipping portal builds (`ignoreCommand`)

`apps/web-portal/vercel.json` sets:

```json
"ignoreCommand": "[ \"$VERCEL_ENV\" = \"preview\" ] && exit 1 || git diff --quiet HEAD^ HEAD -- ."
```

Vercel runs the command from the Root Directory (`apps/web-portal`), so `.` scopes the
diff to the portal. Exit `0` skips the build, exit `1` proceeds:

- **Preview builds (`VERCEL_ENV=preview` — Beta Deploy Hook on `next` and `release/*` PRs):**
  Always exit `1` and build, even if the latest commit on `next` only touched extension
  files, so earlier portal changes on `next` are never skipped when cutting a Beta.
- **Production builds (`VERCEL_ENV=production` on `main`):**
  Skip when `HEAD^..HEAD` did not touch `apps/web-portal` (a skipped deployment reports
  `Vercel => pass`, _"Canceled by Ignored Build Step"_).

## Portal build

```bash
cd apps/web-portal
npm ci && npm run build      # Next.js
npm run test:e2e             # Playwright, loads the built extension
```
