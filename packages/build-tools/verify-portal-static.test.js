import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { inspectPortalStaticSafety } from "./verify-portal-static.js";

const REPO_ROOT = path.resolve(__dirname, "../..");

describe("verify-portal-static", () => {
  it("passes on the real apps/web-portal layout.tsx and page.tsx", () => {
    const layoutSource = fs.readFileSync(
      path.join(REPO_ROOT, "apps/web-portal/src/app/layout.tsx"),
      "utf8"
    );
    const pageSource = fs.readFileSync(
      path.join(REPO_ROOT, "apps/web-portal/src/app/page.tsx"),
      "utf8"
    );

    expect(
      inspectPortalStaticSafety({
        layoutSource,
        pageSource,
        prerenderManifest: { routes: { "/": {} } },
      })
    ).toEqual([]);
  });

  it("flags cookies()/headers() imports in layout.tsx", () => {
    const problems = inspectPortalStaticSafety({
      layoutSource: 'import { cookies } from "next/headers";\nexport default function L() {}',
      pageSource: "export default function P() {}",
    });
    expect(problems.length).toBe(1);
    expect(problems[0]).toContain("next/headers");
  });

  it("flags force-dynamic or revalidate = 0 in page.tsx", () => {
    const problems = inspectPortalStaticSafety({
      layoutSource: "export default function L() {}",
      pageSource: 'export const dynamic = "force-dynamic";\nexport const revalidate = 0;',
    });
    expect(problems.length).toBe(2);
  });

  it("flags prerender-manifest when / is not statically prerendered", () => {
    const problems = inspectPortalStaticSafety({
      layoutSource: "export default function L() {}",
      pageSource: "export default function P() {}",
      prerenderManifest: { routes: { "/_not-found": {} } },
    });
    expect(problems.length).toBe(1);
    expect(problems[0]).toContain("prerender-manifest.json");
  });
});
