import { describe, expect, it } from "vitest";
import {
  betaTagToNumericVersion,
  FALLBACK_STABLE_TAG,
  isBetaNewerThanStable,
  releaseCacheHeaders,
  summarizeReleaseChannels,
  type GitHubReleaseItem,
} from "./releases";

describe("isBetaNewerThanStable", () => {
  it("returns true when beta is ahead of stable", () => {
    expect(isBetaNewerThanStable("1.4.0-beta.34", "v1.3.0")).toBe(true);
    expect(isBetaNewerThanStable("1.5.0-beta.1", "v1.4.0")).toBe(true);
    expect(isBetaNewerThanStable("v2.0.0-beta.1", "v1.9.9")).toBe(true);
    expect(isBetaNewerThanStable("1.4.1-beta.2", "v1.4.0")).toBe(true);
  });

  it("returns false when stable matches or surpasses beta", () => {
    expect(isBetaNewerThanStable("1.4.0-beta.34", "v1.4.0")).toBe(false);
    expect(isBetaNewerThanStable("1.4.0-beta.34", "v1.4.1")).toBe(false);
    expect(isBetaNewerThanStable("1.4.0-beta.34", "v1.5.0")).toBe(false);
    expect(isBetaNewerThanStable("1.3.0-beta.5", "v1.3.0")).toBe(false);
  });

  it("returns false when beta tag is missing or invalid", () => {
    expect(isBetaNewerThanStable(null, "v1.4.0")).toBe(false);
    expect(isBetaNewerThanStable(undefined, "v1.4.0")).toBe(false);
    expect(isBetaNewerThanStable("nightly", "v1.4.0")).toBe(false);
  });
});

describe("betaTagToNumericVersion", () => {
  it("converts prerelease tags to 4-part numeric versions", () => {
    expect(betaTagToNumericVersion("1.4.0-beta.34")).toBe("1.4.0.34");
    expect(betaTagToNumericVersion("v1.5.0-beta.1")).toBe("1.5.0.1");
    expect(betaTagToNumericVersion("1.4.0")).toBe("1.4.0");
    expect(betaTagToNumericVersion(null)).toBeNull();
  });
});

describe("summarizeReleaseChannels", () => {
  const betaRelease: GitHubReleaseItem = {
    tag_name: "1.4.0-beta.34",
    prerelease: true,
    published_at: "2026-12-24T20:00:00Z",
    html_url: "https://github.com/example/repo/releases/tag/1.4.0-beta.34",
    assets: [
      {
        name: "independent-youtube-playlist-manager-firefox-beta.xpi",
        browser_download_url: "https://example.com/beta.xpi",
      },
      {
        name: "independent-youtube-playlist-manager-chrome.zip",
        browser_download_url: "https://example.com/chrome.zip",
      },
      {
        name: "independent-youtube-playlist-manager-edge.zip",
        browser_download_url: "https://example.com/edge.zip",
      },
    ],
  };

  it("marks hasActiveBeta true when latest prerelease is newer than stable", () => {
    const summary = summarizeReleaseChannels([
      betaRelease,
      {
        tag_name: "v1.3.0",
        prerelease: false,
        published_at: "2026-11-24T12:00:00Z",
        html_url: "https://github.com/example/repo/releases/tag/v1.3.0",
      },
    ]);

    expect(summary.hasActiveBeta).toBe(true);
    expect(summary.stable.tag).toBe("v1.3.0");
    expect(summary.beta.tag).toBe("1.4.0-beta.34");
    expect(summary.beta.numericVersion).toBe("1.4.0.34");
    expect(summary.beta.firefoxXpiUrl).toBe("https://example.com/beta.xpi");
    expect(summary.beta.chromeZipUrl).toBe("https://example.com/chrome.zip");
    expect(summary.beta.edgeZipUrl).toBe("https://example.com/edge.zip");
  });

  it("marks hasActiveBeta false when stable v1.4.0 supersedes 1.4.0-beta.34 while preserving beta assets", () => {
    const summary = summarizeReleaseChannels([
      {
        tag_name: "v1.4.0",
        prerelease: false,
        published_at: "2026-12-25T10:00:00Z",
        html_url: "https://github.com/example/repo/releases/tag/v1.4.0",
      },
      betaRelease,
    ]);

    expect(summary.hasActiveBeta).toBe(false);
    expect(summary.stable.tag).toBe("v1.4.0");
    expect(summary.beta.tag).toBe("1.4.0-beta.34");
    expect(summary.beta.firefoxXpiUrl).toBe("https://example.com/beta.xpi");
  });

  it("re-enables hasActiveBeta when a newer 1.5.0-beta.1 prerelease is published", () => {
    const summary = summarizeReleaseChannels([
      {
        tag_name: "1.5.0-beta.1",
        prerelease: true,
        published_at: "2027-01-02T10:00:00Z",
        html_url: "https://github.com/example/repo/releases/tag/1.5.0-beta.1",
      },
      {
        tag_name: "v1.4.0",
        prerelease: false,
        published_at: "2026-12-25T10:00:00Z",
      },
    ]);

    expect(summary.hasActiveBeta).toBe(true);
    expect(summary.stable.tag).toBe("v1.4.0");
    expect(summary.beta.tag).toBe("1.5.0-beta.1");
  });

  it("ignores draft releases and handles empty input gracefully", () => {
    const summary = summarizeReleaseChannels([
      { tag_name: "1.5.0-beta.1", prerelease: true, draft: true },
    ]);

    expect(summary.hasActiveBeta).toBe(false);
    expect(summary.stable.tag).toBe(FALLBACK_STABLE_TAG);
    expect(FALLBACK_STABLE_TAG).toBe("v1.4.0");
    expect(summary.stars).toBeNull();
    expect(summary.beta.tag).toBeNull();
  });

  it("propagates cached repository star counts when provided", () => {
    const summary = summarizeReleaseChannels([], 128);
    expect(summary.stars).toBe(128);
  });
});

describe("releaseCacheHeaders", () => {
  it("forces browser revalidation while caching at the CDN edge", () => {
    expect(releaseCacheHeaders()).toEqual({
      "Cache-Control": "public, max-age=0, must-revalidate",
      "CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
    });
  });

  it("supports custom short TTLs for fallback responses", () => {
    expect(releaseCacheHeaders(60, 120)).toEqual({
      "Cache-Control": "public, max-age=0, must-revalidate",
      "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    });
  });
});
