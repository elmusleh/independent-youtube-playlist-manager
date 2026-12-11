# HANDOFF — current state

> State, not narrative. Older entries (2026-11-01 … 2026-11-06) were retired to
> `HISTORY.md` on 2026-11-29. Trust this file until the repo disagrees.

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
