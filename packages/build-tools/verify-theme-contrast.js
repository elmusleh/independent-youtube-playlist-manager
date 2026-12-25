#!/usr/bin/env node
/* eslint-disable no-console */
/* global chrome, document, getComputedStyle, Node, window */
/**
 * verify-theme-contrast.js
 *
 * Runtime Playwright gate that loads the built extension in Chromium and checks
 * EVERY SPA route (plus the toolbar popup) in BOTH `light` and `dark` themes:
 *   1. Page root applies the requested `data-theme` and body luminance matches.
 *   2. In dark mode, no large visible non-exempt surface renders with a bright
 *      light background (catches white cards / white inputs in dark mode).
 *   3. Visible text elements maintain readable contrast (>= 3.0:1) against their
 *      effective composited opaque background in both light and dark modes.
 *
 * Wired into `npm run test:theme` and `npm run test:extension` (runs on CI,
 * beta releases, and official releases).
 */

const { chromium } = require("playwright");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createFixture, seedExtension, routes } = require("./extension-fixture.js");

const root = path.resolve(__dirname, "../..");
const extensionDir = path.join(root, "dist/chrome");
const THEMES = ["light", "dark"];

/**
 * In-page audit function evaluated inside Playwright.
 * Returns an array of violation objects for the current page & theme.
 */
function auditRenderedTheme({ theme, route }) {
  const parseRgba = (str) => {
    if (!str || str === "transparent") return [0, 0, 0, 0];
    const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)/);
    if (!m) return [0, 0, 0, 0];
    return [Number(m[1]), Number(m[2]), Number(m[3]), m[4] !== undefined ? Number(m[4]) : 1];
  };

  const compositeOver = (fg, bg) => {
    const a = fg[3];
    if (a >= 0.999) return [fg[0], fg[1], fg[2], 1];
    if (a <= 0.001) return bg;
    return [
      fg[0] * a + bg[0] * (1 - a),
      fg[1] * a + bg[1] * (1 - a),
      fg[2] * a + bg[2] * (1 - a),
      1,
    ];
  };

  const relLuminance = ([r, g, b]) => {
    const toLin = (c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  };

  const contrastRatio = (c1, c2) => {
    const l1 = relLuminance(c1);
    const l2 = relLuminance(c2);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  };

  const effectiveBg = (el) => {
    const chain = [];
    let cur = el;
    while (cur && cur.nodeType === Node.ELEMENT_NODE) {
      const bg = parseRgba(getComputedStyle(cur).backgroundColor);
      if (bg[3] > 0.001) chain.push(bg);
      if (bg[3] >= 0.999) break;
      cur = cur.parentElement;
    }
    let acc = theme === "dark" ? [15, 15, 15, 1] : [255, 255, 255, 1];
    for (let i = chain.length - 1; i >= 0; i--) {
      acc = compositeOver(chain[i], acc);
    }
    return acc;
  };

  const violations = [];
  const actualTheme = document.documentElement.dataset.theme;
  if (actualTheme !== theme) {
    violations.push({
      kind: "root-theme",
      route,
      theme,
      detail: `Expected data-theme="${theme}", got "${actualTheme}"`,
    });
  }

  const bodyBg = effectiveBg(document.body);
  const bodyLum = relLuminance(bodyBg);
  if (theme === "dark" && bodyLum > 0.15) {
    violations.push({
      kind: "body-surface",
      route,
      theme,
      detail: `Dark mode body luminance too bright (${bodyLum.toFixed(2)}, rgb(${bodyBg.slice(0, 3).map(Math.round).join(",")}))`,
    });
  }
  if (theme === "light" && bodyLum < 0.7) {
    violations.push({
      kind: "body-surface",
      route,
      theme,
      detail: `Light mode body luminance too dark (${bodyLum.toFixed(2)}, rgb(${bodyBg.slice(0, 3).map(Math.round).join(",")}))`,
    });
  }

  const scope = document.querySelector("main") || document.body;
  const elements = scope.querySelectorAll("*");

  for (const el of elements) {
    const tag = el.tagName.toLowerCase();
    if (
      ["script", "style", "svg", "path", "img", "video", "canvas", "iframe", "option"].includes(tag)
    ) {
      continue;
    }
    if (el.closest("[data-theme-invariant], .qr-svg-wrapper, .qr-box, [aria-hidden='true']")) {
      continue;
    }

    const style = getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.5) {
      continue;
    }

    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) continue;

    const bg = effectiveBg(el);
    const bgLum = relLuminance(bg);

    // 1. Dark mode must never render large bright/white container cards or inputs.
    if (
      theme === "dark" &&
      rect.width >= 100 &&
      rect.height >= 36 &&
      bgLum > 0.65 &&
      parseRgba(style.backgroundColor)[3] > 0.5
    ) {
      violations.push({
        kind: "dark-bright-surface",
        route,
        theme,
        selector: `${tag}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`,
        detail: `Bright surface (lum=${bgLum.toFixed(2)}, bg=${style.backgroundColor}) in dark mode`,
      });
    }

    // 2. Direct text contrast check (catches white-on-white and dark-on-dark).
    if (el.disabled || el.closest(":disabled")) continue;
    let directText = "";
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) directText += child.textContent;
    }
    directText = directText.trim();
    if (!directText) continue;

    // Skip visually-hidden sr-only helpers
    if (rect.width <= 2 || rect.height <= 2 || (style.overflow === "hidden" && rect.height <= 2)) {
      continue;
    }

    const fg = parseRgba(style.color);
    const compositedFg = compositeOver(fg, bg);
    const ratio = contrastRatio(compositedFg, bg);
    if (ratio < 3.0) {
      violations.push({
        kind: "low-contrast-text",
        route,
        theme,
        selector: `${tag}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""}`,
        detail: `Contrast ${ratio.toFixed(2)}:1 (< 3.0) for "${directText.slice(0, 40)}" (fg=${style.color}, bg=rgb(${bg.slice(0, 3).map(Math.round).join(",")}))`,
      });
    }
  }

  return violations;
}

async function applyTheme(page, theme) {
  await page.evaluate(async (t) => {
    localStorage.setItem("yph-theme-choice", t);
    document.documentElement.dataset.theme = t;
    document.documentElement.style.colorScheme = t;
    if (typeof chrome !== "undefined" && chrome.storage?.sync) {
      await new Promise((resolve) => chrome.storage.sync.set({ themeChoice: t }, resolve));
    }
  }, theme);
  await page.waitForTimeout(80);
}

async function main() {
  if (!fs.existsSync(path.join(extensionDir, "manifest.json"))) {
    console.error("dist/chrome/manifest.json missing. Run `npm run build` first.");
    process.exit(1);
  }

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "iypm-theme-contrast-"));
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    headless: true,
    args: [
      "--no-sandbox",
      `--disable-extensions-except=${extensionDir}`,
      `--load-extension=${extensionDir}`,
    ],
  });

  const allViolations = [];
  let checksRun = 0;

  try {
    await context.route("https://**/*", (route) => {
      if (route.request().resourceType() === "image") {
        return route.fulfill({
          contentType: "image/svg+xml",
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#555"/></svg>',
        });
      }
      return route.abort();
    });

    const worker =
      context.serviceWorkers()[0] ||
      (await context.waitForEvent("serviceworker", { timeout: 20000 }));
    const workerUrl = new URL(worker.url());
    const base = `${workerUrl.protocol}//${workerUrl.host}`;

    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.setViewportSize({ width: 1280, height: 900 });

    // Seed extension state once.
    await page.goto(`${base}/editor/index.html#/saved`);
    await page.locator("#app").waitFor();
    await page.evaluate(() => window.getPlaylists());
    await page.evaluate(seedExtension, createFixture());

    for (const theme of THEMES) {
      await applyTheme(page, theme);

      for (const route of routes) {
        await page.goto(`${base}/editor/index.html#${route}`);
        await page.locator("#app").waitFor();
        await page.waitForFunction(
          () => !document.querySelector(".skeleton-grid, .skeleton-shimmer")
        );
        await applyTheme(page, theme);

        const found = await page.evaluate(auditRenderedTheme, { theme, route });
        checksRun += 1;
        allViolations.push(...found);
      }

      // Also verify the toolbar popup in both light and dark modes.
      await page.setViewportSize({ width: 420, height: 700 });
      await page.goto(`${base}/popup/popup.html`);
      await page.locator("body").waitFor();
      await applyTheme(page, theme);
      const popupFound = await page.evaluate(auditRenderedTheme, { theme, route: "/popup" });
      checksRun += 1;
      allViolations.push(...popupFound);
      await page.setViewportSize({ width: 1280, height: 900 });
    }
  } finally {
    await context.close();
    fs.rmSync(profile, { recursive: true, force: true });
  }

  if (allViolations.length > 0) {
    console.error(
      `\x1b[31m[THEME CONTRAST FAILURE]\x1b[0m Found ${allViolations.length} theme/contrast violation(s) across ${checksRun} route-theme checks:`
    );
    for (const v of allViolations) {
      console.error(`  [${v.theme}] ${v.route} ${v.selector || ""} (${v.kind}): ${v.detail}`);
    }
    process.exit(1);
  }

  console.log(
    `\x1b[32m✔ Theme contrast & surface audit passed (${checksRun} route × theme checks across light and dark modes).\x1b[0m`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
