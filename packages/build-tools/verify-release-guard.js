/* eslint-disable no-console */
/**
 * Fails when a pull request into `next` adds a dated release section to CHANGELOG.md.
 *
 * A dated `## [X.Y.Z] - YYYY-MM-DD` heading is how a release is recorded. Only the
 * owner-requested release PR (`next` -> `main`) may add one; everything else keeps its
 * entries under `[Unreleased]`. On 2026-11-05 an agent dated 1.4.0 from a "keep
 * improving" queue and it had to be rolled back — this gate catches that in review.
 *
 * Base branch: RELEASE_GUARD_BASE, else GITHUB_BASE_REF (set on pull_request runs), else
 * `next` for a local feature branch. Pushes to `next`/`main` have no base and are skipped,
 * as is a run where the base CHANGELOG cannot be read (offline, no remote).
 */
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const DATED_HEADING = /^## \[(\d+\.\d+\.\d+[^\]]*)\] - \d{4}-\d{2}-\d{2}/gm;

/** Versions that have a dated section in the given changelog text. */
function datedVersions(changelog) {
  return new Set([...changelog.matchAll(DATED_HEADING)].map((match) => match[1]));
}

/** Dated versions present in `head` but not in `base`, in changelog order. */
function addedReleases(headChangelog, baseChangelog) {
  const base = datedVersions(baseChangelog);
  return [...datedVersions(headChangelog)].filter((version) => !base.has(version));
}

function git(args) {
  return execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
}

function resolveBase() {
  if (process.env.RELEASE_GUARD_BASE) return process.env.RELEASE_GUARD_BASE;
  if (process.env.GITHUB_BASE_REF) return process.env.GITHUB_BASE_REF;
  if (process.env.GITHUB_ACTIONS) return null; // a push run: nothing to compare against
  let branch;
  try {
    branch = git(["branch", "--show-current"]).trim();
  } catch {
    return null;
  }
  return branch && branch !== "next" && branch !== "main" ? "next" : null;
}

function readBaseChangelog(base) {
  try {
    return git(["show", `origin/${base}:CHANGELOG.md`]);
  } catch {
    // Shallow CI checkouts have no origin/<base> ref yet; fetch just that commit.
    try {
      git(["fetch", "--quiet", "--depth=1", "origin", base]);
      return git(["show", "FETCH_HEAD:CHANGELOG.md"]);
    } catch {
      return null;
    }
  }
}

function main() {
  const base = resolveBase();
  if (!base) {
    console.log("✔ Release guard skipped (no pull-request base to compare against).");
    return;
  }
  if (base === "main") {
    console.log("✔ Release guard: PR targets main, so a dated release section is allowed.");
    return;
  }
  const baseChangelog = readBaseChangelog(base);
  if (baseChangelog === null) {
    console.warn(`⚠ Release guard skipped: could not read CHANGELOG.md from origin/${base}.`);
    return;
  }
  const added = addedReleases(
    fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8"),
    baseChangelog
  );
  if (added.length === 0) {
    console.log(`✔ Release guard: no new dated release sections compared with ${base}.`);
    return;
  }
  console.error(
    `\x1b[31m✖ CHANGELOG.md adds dated release section(s) ${added.join(", ")} in a PR into ${base}.\x1b[0m\n` +
      "Only the owner-requested release PR (next -> main) may date a version. Move these\n" +
      "entries back under ## [Unreleased]. See AGENTS.md, Git Workflow > Agents MUST NOT."
  );
  process.exitCode = 1;
}

if (require.main === module) main();

module.exports = { addedReleases, datedVersions };
