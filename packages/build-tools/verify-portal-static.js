#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * verify-portal-static.js
 *
 * Ensures the public web portal landing page (`/`) stays statically prerendered
 * and 100% CDN-cached on Vercel instead of silently regressing into per-request
 * dynamic SSR (for example, by calling `cookies()` or `headers()` in RootLayout).
 */

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const PORTAL_DIR = path.join(root, "apps/web-portal");
const LAYOUT_PATH = path.join(PORTAL_DIR, "src/app/layout.tsx");
const PAGE_PATH = path.join(PORTAL_DIR, "src/app/page.tsx");
const PRERENDER_MANIFEST_PATH = path.join(PORTAL_DIR, ".next/prerender-manifest.json");

const DYNAMIC_PATTERNS = [
  {
    pattern: /from\s+["']next\/headers["']/,
    reason: 'imports dynamic request APIs from "next/headers" (cookies/headers/draftMode)',
  },
  {
    pattern: /\bconnection\s*\(\s*\)/,
    reason: "calls dynamic connection() from next/server",
  },
  {
    pattern: /\bnoStore\s*\(\s*\)/,
    reason: "calls unstable_noStore()/noStore() which disables static caching",
  },
  {
    pattern: /export\s+const\s+dynamic\s*=\s*["']force-dynamic["']/,
    reason: 'sets export const dynamic = "force-dynamic"',
  },
  {
    pattern: /export\s+const\s+revalidate\s*=\s*0\b/,
    reason: "sets export const revalidate = 0",
  },
];

function inspectSource(relativePath, source) {
  const problems = [];
  for (const { pattern, reason } of DYNAMIC_PATTERNS) {
    if (pattern.test(source)) {
      problems.push(
        `${relativePath}: ${reason} — this opts "/" out of static CDN prerendering on Vercel.`
      );
    }
  }
  return problems;
}

function inspectPortalStaticSafety({ layoutSource, pageSource, prerenderManifest = null }) {
  const problems = [
    ...inspectSource("apps/web-portal/src/app/layout.tsx", layoutSource),
    ...inspectSource("apps/web-portal/src/app/page.tsx", pageSource),
  ];

  if (prerenderManifest !== null) {
    const routes = prerenderManifest && prerenderManifest.routes;
    if (!routes || !Object.prototype.hasOwnProperty.call(routes, "/")) {
      problems.push(
        'apps/web-portal/.next/prerender-manifest.json: "/" is missing from static prerendered routes.'
      );
    }
  }

  return problems;
}

function main() {
  const layoutSource = fs.readFileSync(LAYOUT_PATH, "utf8");
  const pageSource = fs.readFileSync(PAGE_PATH, "utf8");
  let prerenderManifest = null;
  if (fs.existsSync(PRERENDER_MANIFEST_PATH)) {
    prerenderManifest = JSON.parse(fs.readFileSync(PRERENDER_MANIFEST_PATH, "utf8"));
  }

  const problems = inspectPortalStaticSafety({ layoutSource, pageSource, prerenderManifest });
  if (problems.length > 0) {
    console.error("✖ Portal static-route verification failed:");
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exitCode = 1;
    return;
  }

  const manifestNote = prerenderManifest ? " + prerender-manifest checked" : "";
  console.log(`✔ Portal static-route verification passed ("/" stays static${manifestNote}).`);
}

if (require.main === module) {
  main();
}

module.exports = { inspectPortalStaticSafety };
