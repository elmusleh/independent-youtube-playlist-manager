# HANDOFF — current state

> State, not narrative. Older entries (2026-11-01 … 2026-11-06) were retired to
> `HISTORY.md` on 2026-11-29. Trust this file until the repo disagrees.

## Snapshot (2026-11-29)

| Item                        | State                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| `main`                      | `076a8d4` — **v1.3.0**, latest release (tag `v1.3.0`)                                                  |
| `next`                      | 1.4.0 **in development**, unreleased; versions already read `1.4.0`; betas publish as `1.4.0-beta.N`   |
| `chore/realign-next-1.4`    | this session's branch → PR into `next` (see below)                                                     |
| `feat/android-tv-companion` | **parked** Android phone/TV prototype, from `next` @ `89dc96f`. On hold by owner; do not merge to next |
| Stores                      | Chrome, Edge, Firefox listings live (links in `README.md`)                                             |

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

1. Owner pushes both branches (`git push -u origin chore/realign-next-1.4
feat/android-tv-companion`), opens the PR into `next`, and merges it when CI is green.
2. Ask Dependabot to recreate #122 and #123 (`@dependabot recreate`) so they run on the
   new toolchain. Bump Playwright by hand in root + portal together when needed.
3. Owner picks the remaining 1.4 scope from `PLAN.md`.
4. Store secrets for `publish-stores` — `docs/TODO_RELEASE_AUTOMATION.md`.

## Traps

- **Never release without the owner asking for that release.** Agents must not use an
  admin override. `main` protection today: required checks, linear history, conversation
  resolution, `enforce_admins` on, 0 required approvals. Requiring 1 approval would block
  the owner too (no self-approval) unless `enforce_admins` is turned off — owner decision.
- Use npm 11 / Node 24 for lockfiles. `npm run check` fails on lockfile drift.
- Playwright must match across trees (`verify-tooling-versions.js`).
- Untracked, not committed: `.agentsroom/` (tool cache) and
  `docs/process/DAILY_ANALYSIS_2026_11_06.md` (owner's; it wrongly calls v1.4 release-ready).
- Ignored leftovers on disk from the parked apps (`apps/mobile-app/android/` build output,
  `packages/sync-crypto/node_modules/`) can be deleted by hand.
