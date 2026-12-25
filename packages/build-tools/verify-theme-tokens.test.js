import { describe, it, expect } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { auditExtensionThemeTokens } = require("./verify-theme-tokens.js");

function makeTempRepo(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "iypm-theme-audit-"));
  for (const [relPath, content] of Object.entries(files)) {
    const full = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf8");
  }
  return dir;
}

describe("verify-theme-tokens", () => {
  it("passes on the real repository", () => {
    const res = auditExtensionThemeTokens();
    expect(res.undefinedVars).toEqual([]);
    expect(res.hardcodedLightBgs).toEqual([]);
    expect(res.filesScanned).toBeGreaterThan(20);
  });

  it("flags undefined CSS custom properties", () => {
    const dir = makeTempRepo({
      "apps/browser-extension/playlist-manager/src/css/design-tokens.css":
        ":root { --color-bg-secondary: #f8f8f8; }\n[data-theme='dark'] { --color-bg-secondary: #1f1f1f; }",
      "apps/browser-extension/playlist-manager/src/components/BadCard.svelte":
        "<div class='x'></div><style>.x { background: var(--card-bg, #fafafa); }</style>",
    });
    const res = auditExtensionThemeTokens(dir);
    expect(res.undefinedVars).toHaveLength(1);
    expect(res.undefinedVars[0].varName).toBe("--card-bg");
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("flags unannotated hardcoded light backgrounds and allows theme-invariant comments", () => {
    const dir = makeTempRepo({
      "apps/browser-extension/playlist-manager/src/css/design-tokens.css":
        ":root { --color-bg-primary: #fff; }",
      "apps/browser-extension/playlist-manager/src/components/Card.svelte": [
        "<div class='bad'></div><div class='qr'></div>",
        "<style>",
        "  .bad { background: #fafafa; }",
        "  .qr { background: #ffffff; /* theme-invariant: QR quiet zone */ }",
        "</style>",
      ].join("\n"),
    });
    const res = auditExtensionThemeTokens(dir);
    expect(res.undefinedVars).toEqual([]);
    expect(res.hardcodedLightBgs).toHaveLength(1);
    expect(res.hardcodedLightBgs[0].snippet).toContain("#fafafa");
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
