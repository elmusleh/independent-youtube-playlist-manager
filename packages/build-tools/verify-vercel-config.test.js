import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { validateVercelConfig } from "./verify-vercel-config.js";

const repoRoot = path.resolve(__dirname, "../..");

describe("Vercel config guard", () => {
  it("rejects forbidden rootDirectory key", () => {
    const problems = validateVercelConfig("vercel.json", { rootDirectory: "apps/web-portal" });
    expect(problems.some((p) => p.includes('"rootDirectory"'))).toBe(true);
  });

  it("rejects disabling all branches without keeping main enabled", () => {
    const problems = validateVercelConfig("apps/web-portal/vercel.json", {
      git: { deploymentEnabled: { "**": false } },
    });
    expect(problems.some((p) => p.includes('"main": true'))).toBe(true);
  });

  it("rejects invalid git.deploymentEnabled values", () => {
    const problems = validateVercelConfig("apps/web-portal/vercel.json", {
      git: { deploymentEnabled: { main: "yes" } },
    });
    expect(problems.some((p) => p.includes('"git.deploymentEnabled"'))).toBe(true);
  });

  it("validates the live apps/web-portal/vercel.json beta-only preview policy", () => {
    const configPath = path.join(repoRoot, "apps/web-portal/vercel.json");
    const parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));

    expect(validateVercelConfig("apps/web-portal/vercel.json", parsed)).toEqual([]);
    expect(parsed.git?.deploymentEnabled).toEqual({
      "**": false,
      main: true,
      "release/*": true,
    });
    expect(parsed.ignoreCommand).toContain('"$VERCEL_ENV" = "preview"');
    expect(parsed.ignoreCommand).toContain("git diff --quiet HEAD^ HEAD -- .");
  });

  it("wires on-demand Vercel Beta Preview deploy hook in beta-release.yml", () => {
    const workflowPath = path.join(repoRoot, ".github/workflows/beta-release.yml");
    const yaml = fs.readFileSync(workflowPath, "utf8");

    expect(yaml).toContain("deploy_portal:");
    expect(yaml).toContain("secrets.VERCEL_BETA_DEPLOY_HOOK");
    expect(yaml).toContain("https://api.vercel.com/v1/integrations/deploy/*");
    expect(yaml).toContain("https://iypm-git-next-elmuslehs-projects.vercel.app");
  });
});
