import { describe, expect, it } from "vitest";
import {
  betaTagToNumericVersion,
  FALLBACK_STABLE_TAG,
  summarizeReleaseChannels,
} from "../../apps/web-portal/src/lib/releases";

describe("web portal release channels", () => {
  it("converts beta tags into Firefox/Chrome numeric manifest versions", () => {
    expect(betaTagToNumericVersion("1.4.0-beta.17")).toBe("1.4.0.17");
    expect(betaTagToNumericVersion("v1.4.0-beta.3")).toBe("1.4.0.3");
    expect(betaTagToNumericVersion("1.3.0")).toBe("1.3.0");
    expect(betaTagToNumericVersion(null)).toBeNull();
  });

  it("summarizes latest stable release and latest beta prerelease assets including signed XPI", () => {
    const summary = summarizeReleaseChannels([
      {
        tag_name: "1.4.0-beta.18",
        prerelease: true,
        published_at: "2026-12-24T12:00:00Z",
        html_url: "https://github.com/org/repo/releases/tag/1.4.0-beta.18",
        assets: [
          {
            name: "independent-youtube-playlist-manager-firefox-beta.xpi",
            browser_download_url: "https://example.test/beta.xpi",
          },
          {
            name: "independent-youtube-playlist-manager-chrome.zip",
            browser_download_url: "https://example.test/chrome.zip",
          },
          {
            name: "independent-youtube-playlist-manager-edge.zip",
            browser_download_url: "https://example.test/edge.zip",
          },
        ],
      },
      {
        tag_name: "v1.3.0",
        prerelease: false,
        published_at: "2026-11-05T12:00:00Z",
        html_url: "https://github.com/org/repo/releases/tag/v1.3.0",
      },
    ]);

    expect(summary.stable.tag).toBe("v1.3.0");
    expect(summary.beta.tag).toBe("1.4.0-beta.18");
    expect(summary.beta.numericVersion).toBe("1.4.0.18");
    expect(summary.beta.firefoxXpiUrl).toBe("https://example.test/beta.xpi");
    expect(summary.beta.chromeZipUrl).toBe("https://example.test/chrome.zip");
    expect(summary.beta.edgeZipUrl).toBe("https://example.test/edge.zip");
  });

  it("falls back safely when GitHub releases list is empty", () => {
    const summary = summarizeReleaseChannels([]);
    expect(summary.stable.tag).toBe(FALLBACK_STABLE_TAG);
    expect(summary.beta.tag).toBeNull();
    expect(summary.beta.firefoxXpiUrl).toBeNull();
  });
});
