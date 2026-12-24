#!/usr/bin/env node
/**
 * Sign `dist/firefox-beta` as an unlisted (self-distributed) AMO `.xpi` so any
 * tester with the link can install it directly in standard Firefox Desktop &
 * Firefox Android without listing it publicly on AMO.
 */
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "../..");
const config = { ...process.env };
const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(AMO_API_KEY|AMO_API_SECRET)\s*=\s*(.*?)\s*$/);
    if (match && !config[match[1]]) config[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
  }
}

if (!config.AMO_API_KEY || !config.AMO_API_SECRET) {
  throw new Error("Configure AMO_API_KEY and AMO_API_SECRET before signing the Firefox Beta XPI.");
}

const sourceDir = path.join(root, "dist", "firefox-beta");
const artifactsDir = path.join(root, "dist", "amo-beta");
const targetXpi = path.join(root, "dist", "independent-youtube-playlist-manager-firefox-beta.xpi");

if (!fs.existsSync(path.join(sourceDir, "manifest.json"))) {
  throw new Error("Missing dist/firefox-beta/manifest.json; run build-firefox-beta.js first.");
}

fs.rmSync(artifactsDir, { recursive: true, force: true });
fs.mkdirSync(artifactsDir, { recursive: true });

const result = spawnSync(
  "npx",
  [
    "--yes",
    "web-ext@10.8.0",
    "sign",
    "--no-config-discovery",
    "--no-input",
    `--source-dir=${sourceDir}`,
    `--artifacts-dir=${artifactsDir}`,
    "--channel=unlisted",
  ],
  {
    cwd: root,
    env: {
      ...process.env,
      WEB_EXT_API_KEY: config.AMO_API_KEY,
      WEB_EXT_API_SECRET: config.AMO_API_SECRET,
    },
    stdio: "inherit",
  }
);

if (result.error) throw result.error;
if ((result.status ?? 1) !== 0) {
  process.exitCode = result.status ?? 1;
  return;
}

const xpis = fs.readdirSync(artifactsDir).filter((f) => f.endsWith(".xpi"));
if (xpis.length === 0) {
  throw new Error("web-ext sign completed without producing an .xpi artifact.");
}
fs.copyFileSync(path.join(artifactsDir, xpis[0]), targetXpi);
process.stdout.write(`Signed unlisted Firefox Beta XPI at ${targetXpi}\n`);
