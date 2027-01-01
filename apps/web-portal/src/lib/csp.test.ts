import { describe, expect, it } from "vitest";
import { buildPortalCsp } from "./csp";

describe("buildPortalCsp", () => {
  it("locks down framing, embeds, base-uri, and external script/connect origins", () => {
    const csp = buildPortalCsp();
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com");
    expect(csp).toContain(
      "connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com"
    );
    expect(csp).not.toContain("'unsafe-eval'");
  });
});
