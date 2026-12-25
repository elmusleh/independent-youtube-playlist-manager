import { describe, expect, it } from "vitest";
import { addedReleases, datedVersions } from "./verify-release-guard.js";

const base = `# Changelog

## [Unreleased]

- Pending work.

## [1.3.0] - 2026-11-05

- Shipped.
`;

describe("Release guard", () => {
  it("reads only dated version headings", () => {
    expect([...datedVersions(base)]).toEqual(["1.3.0"]);
  });

  it("passes when the PR keeps new work under Unreleased", () => {
    const head = base.replace("- Pending work.", "- Pending work.\n- More pending work.");
    expect(addedReleases(head, base)).toEqual([]);
  });

  it("flags a newly dated release section", () => {
    const head = base.replace("## [Unreleased]\n", "## [Unreleased]\n\n## [1.4.0] - 2026-11-29\n");
    expect(addedReleases(head, base)).toEqual(["1.4.0"]);
  });

  it("treats pre-release versions as releases too", () => {
    const head = base.replace(
      "## [Unreleased]\n",
      "## [Unreleased]\n\n## [1.4.0-beta.1] - 2026-11-29\n"
    );
    expect(addedReleases(head, base)).toEqual(["1.4.0-beta.1"]);
  });

  it("does not flag a removed dated section", () => {
    expect(addedReleases("# Changelog\n\n## [Unreleased]\n", base)).toEqual([]);
  });
});
