#!/usr/bin/env node
/* eslint-disable no-console */
/**
 * verify-theme-tokens.js
 *
 * Automated static quality gate enforcing extension theme & color consistency:
 * 1. Every `var(--*)` referenced in extension `.svelte` and `.css` files must be
 *    defined in a canonical token stylesheet (or locally in the same file).
 *    Undefined variables silently fall back to hardcoded light/dark colors and
 *    cause glaring theme mismatches (e.g. white cards on dark backgrounds).
 * 2. Component/view styles must not hardcode light surface backgrounds
 *    (`#fff`, `#ffffff`, `#fafafa`, `#f8f8f8`, `white`, opaque white `rgba(...)`,
 *    etc.) unless explicitly marked with `/* theme-invariant: <reason> *\/`.
 *
 * Wired into `npm run check` and `npm run build` so every PR, beta, and release
 * is verified automatically.
 */

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");

const CANONICAL_TOKEN_FILES = [
  "apps/browser-extension/playlist-manager/src/css/design-tokens.css",
  "apps/browser-extension/playlist-manager/src/css/responsive.css",
  "apps/browser-extension/playlist-manager/public/global.css",
  "apps/browser-extension/playlist-manager/public/theme-init.css",
  "apps/browser-extension/popup/popup.css",
];

const IGNORED_DIRS = new Set(["node_modules", "editor", "assets"]);

const HARDCODED_LIGHT_BG_RE =
  /(?:#(?:fff|ffffff|fefefe|fdfdfd|fcfcfc|fbfbfb|fafafa|f9f9f9|f8f8f8|f7f7f7|f6f6f7|f5f5f5|f4f4f4|f3f4f6|f2f2f2|f0f0f0|eee|eeeeee|e5e5e5|e5e7eb|fee2e2)\b|\bwhite\b|rgb\(\s*25[0-5]\s*,\s*25[0-5]\s*,\s*25[0-5]\s*\)|rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*(?:0?\.[5-9]|1(?:\.0+)?)\s*\))/i;

function walkStyleFiles(dir) {
  let results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name)) continue;
      results = results.concat(walkStyleFiles(path.join(dir, entry.name)));
    } else if (/\.(svelte|css)$/.test(entry.name)) {
      results.push(path.join(dir, entry.name));
    }
  }
  return results;
}

function extractDefinedVars(text) {
  const vars = new Set();
  for (const match of text.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) {
    vars.add(match[1]);
  }
  return vars;
}

function extractStyleBlocks(filePath, content) {
  if (!filePath.endsWith(".svelte")) {
    return [{ css: content, lineOffset: 0 }];
  }
  const blocks = [];
  const regex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const lineOffset = content.slice(0, match.index).split("\n").length - 1;
    blocks.push({ css: match[1], lineOffset });
  }
  return blocks;
}

function auditExtensionThemeTokens(repoRoot = root) {
  const canonicalSet = new Set(CANONICAL_TOKEN_FILES.map((rel) => path.join(repoRoot, rel)));
  const globalDefined = new Set();

  for (const tokenFile of canonicalSet) {
    if (!fs.existsSync(tokenFile)) continue;
    const text = fs.readFileSync(tokenFile, "utf8");
    for (const v of extractDefinedVars(text)) globalDefined.add(v);
  }

  const scanRoot = path.join(repoRoot, "apps/browser-extension");
  const files = fs.existsSync(scanRoot) ? walkStyleFiles(scanRoot) : [];

  const undefinedVars = [];
  const hardcodedLightBgs = [];

  for (const filePath of files) {
    const relPath = path.relative(repoRoot, filePath);
    const content = fs.readFileSync(filePath, "utf8");
    const localDefined = extractDefinedVars(content);
    const lines = content.split("\n");

    // 1. Check every `var(--name)` reference in the file (including inline styles in markup).
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      for (const match of line.matchAll(/var\(\s*(--[a-zA-Z0-9_-]+)/g)) {
        const varName = match[1];
        if (!globalDefined.has(varName) && !localDefined.has(varName)) {
          undefinedVars.push({
            file: relPath,
            line: i + 1,
            varName,
            snippet: line.trim(),
          });
        }
      }
    }

    // 2. Check non-canonical style blocks for unannotated hardcoded light backgrounds.
    if (canonicalSet.has(filePath)) continue;
    const blocks = extractStyleBlocks(filePath, content);
    for (const { css, lineOffset } of blocks) {
      const cssLines = css.split("\n");
      for (let i = 0; i < cssLines.length; i++) {
        const rawLine = cssLines[i];
        const trimmed = rawLine.trim();
        if (!trimmed || trimmed.startsWith("/*") || trimmed.startsWith("*")) continue;
        if (rawLine.includes("theme-invariant:")) continue;

        const declMatches = [
          ...trimmed.matchAll(/(?:^|[;{]\s*)(?:background|background-color)\s*:([^;}\n]+)/gi),
        ];
        if (declMatches.length === 0) continue;

        for (const decl of declMatches) {
          const val = decl[1].replace(/var\([^)]*\)/g, "VAR");
          if (HARDCODED_LIGHT_BG_RE.test(val)) {
            hardcodedLightBgs.push({
              file: relPath,
              line: lineOffset + i + 1,
              snippet: trimmed,
            });
            break;
          }
        }
      }
    }
  }

  return { undefinedVars, hardcodedLightBgs, filesScanned: files.length };
}

if (require.main === module) {
  const { undefinedVars, hardcodedLightBgs, filesScanned } = auditExtensionThemeTokens(root);

  if (undefinedVars.length > 0) {
    console.error(
      `\x1b[31m[THEME TOKEN VIOLATION]\x1b[0m Found ${undefinedVars.length} undefined CSS variable reference(s):`
    );
    for (const item of undefinedVars) {
      console.error(`  ${item.file}:${item.line}  ${item.varName}  ->  ${item.snippet}`);
    }
    console.error(
      `  -> Fix: Use a canonical token from src/css/design-tokens.css (e.g. --color-bg-secondary, --text-color)`
    );
    console.error(
      `          or define the token for BOTH :root (light) and [data-theme="dark"] in design-tokens.css.`
    );
  }

  if (hardcodedLightBgs.length > 0) {
    console.error(
      `\x1b[31m[THEME SURFACE VIOLATION]\x1b[0m Found ${hardcodedLightBgs.length} hardcoded light background(s):`
    );
    for (const item of hardcodedLightBgs) {
      console.error(`  ${item.file}:${item.line}  ->  ${item.snippet}`);
    }
    console.error(
      `  -> Fix: Replace with a semantic surface token (var(--color-bg-primary), var(--color-bg-secondary))`
    );
    console.error(
      `          or add an inline /* theme-invariant: <reason> */ comment if intentionally fixed.`
    );
  }

  if (undefinedVars.length > 0 || hardcodedLightBgs.length > 0) {
    console.error(
      `\n\x1b[31mTheme token verification failed. See AGENTS.md for theme & color rules.\x1b[0m\n`
    );
    process.exit(1);
  }

  console.log(
    `\x1b[32m✔ Theme token & surface verification passed (${filesScanned} files scanned, 0 undefined tokens, 0 hardcoded light surfaces).\x1b[0m`
  );
}

module.exports = { auditExtensionThemeTokens, HARDCODED_LIGHT_BG_RE };
