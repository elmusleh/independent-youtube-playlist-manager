// Uploads the Chrome ZIP and publishes it via the Chrome Web Store API v1.1.
// Env: CWS_EXTENSION_ID, CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN. Use --dry-run to skip network calls.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const zipPath = path.join(root, "dist/independent-youtube-playlist-manager-chrome.zip");
const e = process.env;
const dryRun = process.argv.includes("--dry-run");

async function main() {
  if (!fs.existsSync(zipPath)) throw new Error(`Missing ${zipPath}; run npm run pack first.`);
  if (dryRun) return console.log("DRY RUN: would upload and publish the Chrome ZIP.");
  for (const k of ["CWS_EXTENSION_ID", "CWS_CLIENT_ID", "CWS_CLIENT_SECRET", "CWS_REFRESH_TOKEN"])
    if (!e[k]) throw new Error(`Configure ${k}.`);
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: e.CWS_CLIENT_ID,
      client_secret: e.CWS_CLIENT_SECRET,
      refresh_token: e.CWS_REFRESH_TOKEN,
      grant_type: "refresh_token",
    }),
  });
  const { access_token: token } = await tokenRes.json();
  if (!token) throw new Error("Could not obtain a Google access token.");
  const headers = { Authorization: `Bearer ${token}`, "x-goog-api-version": "2" };
  const up = await (
    await fetch(
      `https://www.googleapis.com/upload/chromewebstore/v1.1/items/${e.CWS_EXTENSION_ID}`,
      {
        method: "PUT",
        headers,
        body: fs.readFileSync(zipPath),
      }
    )
  ).json();
  if (up.uploadState !== "SUCCESS") throw new Error(`Chrome upload failed: ${JSON.stringify(up)}`);
  const pub = await (
    await fetch(
      `https://www.googleapis.com/chromewebstore/v1.1/items/${e.CWS_EXTENSION_ID}/publish`,
      { method: "POST", headers }
    )
  ).json();
  if (!(pub.status || []).includes("OK") && !(pub.status || []).includes("ITEM_PENDING_REVIEW"))
    throw new Error(`Chrome publish failed: ${JSON.stringify(pub)}`);
  console.log("Chrome submission accepted; awaiting Google review.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
