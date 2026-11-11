// Uploads the Edge ZIP and submits it via the Edge Add-ons Publish API (v1.1).
// Env: EDGE_PRODUCT_ID, EDGE_CLIENT_ID, EDGE_API_KEY. Use --dry-run to skip network calls.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const zipPath = path.join(root, "dist/independent-youtube-playlist-manager-edge.zip");
const { EDGE_PRODUCT_ID: id, EDGE_CLIENT_ID: client, EDGE_API_KEY: key } = process.env;
const dryRun = process.argv.includes("--dry-run");
const base = "https://api.addons.microsoftedge.microsoft.com/v1/products";

async function main() {
  if (!fs.existsSync(zipPath)) throw new Error(`Missing ${zipPath}; run npm run pack first.`);
  if (dryRun) return console.log("DRY RUN: would upload and submit the Edge ZIP.");
  if (!id || !client || !key)
    throw new Error("Configure EDGE_PRODUCT_ID, EDGE_CLIENT_ID and EDGE_API_KEY.");
  const headers = { Authorization: `ApiKey ${key}`, "X-ClientID": client };
  const upload = await fetch(`${base}/${id}/submissions/draft/package`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/zip" },
    body: fs.readFileSync(zipPath),
  });
  if (upload.status !== 202)
    throw new Error(`Edge upload failed: ${upload.status} ${await upload.text()}`);
  await poll(
    `${base}/${id}/submissions/draft/package/operations/${upload.headers.get("location")}`,
    headers
  );
  const submit = await fetch(`${base}/${id}/submissions`, {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body: JSON.stringify({ notes: `Automated release ${process.env.GITHUB_REF_NAME || ""}` }),
  });
  if (submit.status !== 202)
    throw new Error(`Edge submit failed: ${submit.status} ${await submit.text()}`);
  await poll(`${base}/${id}/submissions/operations/${submit.headers.get("location")}`, headers);
  console.log("Edge submission accepted; awaiting Microsoft review.");
}

async function poll(url, headers) {
  for (let i = 0; i < 60; i++) {
    const res = await fetch(url, { headers });
    const body = await res.json().catch(() => ({}));
    if (body.status === "Succeeded") return;
    if (body.status === "Failed") throw new Error(`Edge operation failed: ${JSON.stringify(body)}`);
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error("Edge operation timed out.");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
