/* eslint-disable no-console */
/**
 * Fails when a package.json and its package-lock.json disagree.
 *
 * CI installs every tree with `npm ci`, which refuses an out-of-sync lockfile. Catching
 * that here, in `npm run check`, turns a red CI run (and a stuck Dependabot PR) into a
 * local error with the fix printed next to it. `--dry-run` resolves the tree against the
 * lockfile without touching node_modules, so this is safe to run at any time.
 */
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const trees = [".", "apps/browser-extension/playlist-manager", "apps/web-portal"];
const failures = [];

for (const tree of trees) {
  const result = spawnSync(
    "npm",
    ["ci", "--dry-run", "--ignore-scripts", "--no-audit", "--no-fund"],
    { cwd: path.resolve(root, tree), encoding: "utf8", timeout: 120000 }
  );
  if (result.status !== 0) {
    const reason = `${result.stderr || ""}`
      .split("\n")
      .filter((line) => /Missing:|Invalid:|in sync/.test(line))
      .slice(0, 5)
      .join("\n");
    failures.push({ tree, reason: reason || result.error?.message || "npm ci --dry-run failed" });
  }
}

if (failures.length) {
  for (const { tree, reason } of failures) {
    console.error(`\x1b[31m✖ Lockfile out of sync in ${tree}\x1b[0m\n${reason}`);
  }
  const npmVersion = (require("../../package.json").packageManager || "npm@11").replace("npm@", "");
  console.error(
    `\nRun \`npm install\` in each tree above with npm ${npmVersion} (the version CI uses), then commit the lockfile.`
  );
  process.exitCode = 1;
} else {
  console.log(`✔ Lockfiles in sync across ${trees.length} trees.`);
}
