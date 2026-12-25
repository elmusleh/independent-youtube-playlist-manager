#!/usr/bin/env node
/**
 * Build a side-by-side Firefox Beta package (`dist/firefox-beta`) with a dedicated
 * Gecko extension ID so testers can install the unlisted Beta `.xpi` alongside
 * the public AMO Stable extension without data or ID conflicts.
 */
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "../..");
const srcDir = path.join(root, "dist", "firefox");
const outDir = path.join(root, "dist", "firefox-beta");
const outZip = path.join(root, "dist", "independent-youtube-playlist-manager-firefox-beta.zip");

const BETA_GECKO_ID = "independent-yt-playlist-manager-beta@elmusleh.github.io";

if (!fs.existsSync(path.join(srcDir, "manifest.json"))) {
  throw new Error("Missing dist/firefox/manifest.json; run `npm run build` first.");
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(srcDir, outDir, { recursive: true });

const manifestPath = path.join(outDir, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

manifest.name = "Independent YouTube Playlist Manager (Beta)";
manifest.short_name = "IYPM Beta";
manifest.browser_specific_settings = manifest.browser_specific_settings || {};
manifest.browser_specific_settings.gecko = {
  ...(manifest.browser_specific_settings.gecko || {}),
  id: BETA_GECKO_ID,
};

const updateUrl = (process.env.FIREFOX_BETA_UPDATE_URL || "").trim();
if (updateUrl) {
  manifest.browser_specific_settings.gecko.update_url = updateUrl;
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");

if (fs.existsSync(outZip)) fs.rmSync(outZip, { force: true });
execFileSync("zip", ["-r", "-FS", outZip, "."], { cwd: outDir, stdio: "inherit" });
process.stdout.write(`Built Firefox Beta package (${BETA_GECKO_ID}) at ${outZip}\n`);
