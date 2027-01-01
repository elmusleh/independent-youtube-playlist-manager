/* eslint-disable no-console */
/* global document, innerWidth, innerHeight, window */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { sizes } = require("./extension-fixture.js");
const portalUrl = process.env.IYPM_PORTAL_URL || "http://localhost:3050";

async function main() {
  const browser = await chromium.launch({ channel: "chromium", headless: true });
  const output = path.resolve(__dirname, "../../dist/verification");
  fs.mkdirSync(output, { recursive: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    const hydrationOrCspErrors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      const text = message.text();
      if (/hydrat|content security policy|refused to (load|execute|connect)/i.test(text)) {
        // Local `next start` does not mount Vercel's edge-injected /_vercel/* scripts.
        if (!text.includes("/_vercel/")) {
          hydrationOrCspErrors.push(text);
        }
      }
    });
    await page.route("https://**/*", (route) => route.abort());
    const report = [];
    let cspHeaderPresent = false;
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      const res = await page.goto(portalUrl + "/");
      if (res && res.headers()["content-security-policy"]) {
        cspHeaderPresent = true;
      }
      await page.getByRole("heading", { level: 1 }).waitFor();
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `Portal overflows at ${width}px`
      );
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      assert(
        await page.evaluate(
          () => document.querySelector("footer").getBoundingClientRect().bottom <= innerHeight + 1
        ),
        `Footer is clipped at ${width}px`
      );
      report.push({ width, height, passed: true });
      if (width === 390 || width === 1440)
        await page.screenshot({ path: path.join(output, `portal-${width}.png`), fullPage: true });
    }
    assert(cspHeaderPresent, "Expected Content-Security-Policy header on portal /");

    // Verify cookie-backed Dark theme and Arabic RTL persist across full reload without hydration errors.
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(portalUrl + "/", { waitUntil: "networkidle" });
    await page.getByTestId("theme-option-dark").click();
    await page.getByTestId("language-toggle-button").click();
    await page.getByTestId("language-option-ar").click();
    await page.reload({ waitUntil: "networkidle" });
    const persisted = await page.evaluate(() => ({
      theme: document.documentElement.getAttribute("data-theme"),
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
    }));
    assert.deepEqual(
      persisted,
      { theme: "dark", lang: "ar", dir: "rtl" },
      "Dark theme and Arabic RTL must persist across reload"
    );

    for (const method of ["get", "post"]) {
      const response = await page.request[method](portalUrl + "/api/sync", {
        headers: { authorization: "Bearer yph_invalid_release_test" },
        ...(method === "post" ? { data: { payload: {} } } : {}),
      });
      assert(
        [401, 503].includes(response.status()),
        "Unconfigured or unauthorized sync reported success"
      );
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(hydrationOrCspErrors, []);
    fs.writeFileSync(
      path.join(output, "portal-report.json"),
      JSON.stringify(
        {
          layouts: report,
          cspHeaderPresent,
          preferencesPersistAcrossReload: true,
          syncFailsClosed: true,
        },
        null,
        2
      )
    );
    console.log(
      `PASS: portal at ${sizes.length} viewport sizes, CSP header active, dark+RTL reload persistence verified, no hydration/runtime errors, unauthorized/unconfigured sync rejected.`
    );
  } finally {
    await browser.close();
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
