import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  betaTagToNumericVersion,
  compareReleaseTags,
  FALLBACK_STABLE_TAG,
  fetchGitHubReleases,
  fetchGitHubStars,
  getLastKnownReleases,
  getLastKnownStars,
  GITHUB_LATEST_RELEASE_API,
  GITHUB_RELEASES_API,
  GITHUB_REPO_API,
  isBetaNewerThanStable,
  noStoreHeaders,
  pickLatestSignedFirefoxBeta,
  releaseCacheHeaders,
  RELEASES_REVALIDATE_SECONDS,
  resetReleaseCacheForTests,
  summarizeReleaseChannels,
  type GitHubReleaseItem,
} from "./releases";

describe("compareReleaseTags & isBetaNewerThanStable", () => {
  it("orders alpha < beta < rc < stable and compares numeric suffixes", () => {
    expect(compareReleaseTags("1.4.0-beta.10", "1.4.0-beta.2")).toBeGreaterThan(0);
    expect(compareReleaseTags("1.4.0-rc.1", "1.4.0-beta.34")).toBeGreaterThan(0);
    expect(compareReleaseTags("1.4.0-beta.1", "1.4.0-alpha.9")).toBeGreaterThan(0);
    expect(compareReleaseTags("v1.4.0", "1.4.0-rc.3")).toBeGreaterThan(0);
    expect(compareReleaseTags("v1.4.1", "v1.4.0")).toBeGreaterThan(0);
  });

  it("returns true when prerelease is strictly ahead of stable", () => {
    expect(isBetaNewerThanStable("1.4.0-beta.34", "v1.3.0")).toBe(true);
    expect(isBetaNewerThanStable("1.5.0-beta.1", "v1.4.0")).toBe(true);
    expect(isBetaNewerThanStable("1.5.0-alpha.1", "v1.4.0")).toBe(true);
    expect(isBetaNewerThanStable("1.5.0-rc.1", "v1.4.0")).toBe(true);
    expect(isBetaNewerThanStable("v2.0.0-beta.1", "v1.9.9")).toBe(true);
    expect(isBetaNewerThanStable("1.4.1-beta.2", "v1.4.0")).toBe(true);
  });

  it("returns false when stable matches or surpasses prerelease", () => {
    expect(isBetaNewerThanStable("1.4.0-beta.34", "v1.4.0")).toBe(false);
    expect(isBetaNewerThanStable("1.4.0-rc.2", "v1.4.0")).toBe(false);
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
    expect(betaTagToNumericVersion("1.5.0-rc.2")).toBe("1.5.0.2");
    expect(betaTagToNumericVersion("1.5.0-alpha.3")).toBe("1.5.0.3");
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

  it("picks highest semver stable and prerelease even when GitHub returns items out of order", () => {
    const summary = summarizeReleaseChannels([
      {
        tag_name: "v1.3.1",
        prerelease: false,
        published_at: "2026-12-26T10:00:00Z",
      },
      {
        tag_name: "1.5.0-beta.2",
        prerelease: true,
        published_at: "2026-12-26T09:00:00Z",
      },
      {
        tag_name: "v1.4.0",
        prerelease: false,
        published_at: "2026-12-25T10:00:00Z",
      },
      {
        tag_name: "1.5.0-beta.10",
        prerelease: true,
        published_at: "2026-12-25T12:00:00Z",
      },
    ]);

    expect(summary.stable.tag).toBe("v1.4.0");
    expect(summary.beta.tag).toBe("1.5.0-beta.10");
    expect(summary.hasActiveBeta).toBe(true);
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

describe("pickLatestSignedFirefoxBeta", () => {
  it("picks the highest-semver prerelease carrying a signed .xpi asset", () => {
    const entry = pickLatestSignedFirefoxBeta([
      {
        tag_name: "1.5.0-beta.3",
        prerelease: true,
        assets: [{ name: "chrome.zip", browser_download_url: "https://example.com/chrome.zip" }],
      },
      {
        tag_name: "1.5.0-beta.2",
        prerelease: true,
        assets: [
          {
            name: "independent-youtube-playlist-manager-firefox-beta.xpi",
            browser_download_url: "https://example.com/1.5.0-beta.2.xpi",
          },
        ],
      },
      {
        tag_name: "1.4.0-beta.34",
        prerelease: true,
        assets: [
          {
            name: "independent-youtube-playlist-manager-firefox-beta.xpi",
            browser_download_url: "https://example.com/1.4.0-beta.34.xpi",
          },
        ],
      },
    ]);

    expect(entry).toEqual({
      version: "1.5.0.2",
      update_link: "https://example.com/1.5.0-beta.2.xpi",
    });
  });

  it("ignores drafts and stable releases", () => {
    expect(
      pickLatestSignedFirefoxBeta([
        {
          tag_name: "v1.4.0",
          prerelease: false,
          assets: [{ name: "addon.xpi", browser_download_url: "https://example.com/stable.xpi" }],
        },
        {
          tag_name: "1.5.0-beta.1",
          prerelease: true,
          draft: true,
          assets: [{ name: "addon.xpi", browser_download_url: "https://example.com/draft.xpi" }],
        },
      ])
    ).toBeNull();
  });
});

describe("fetchGitHubReleases & last-known-good fallback", () => {
  const originalToken = process.env.GITHUB_TOKEN;

  beforeEach(() => {
    resetReleaseCacheForTests();
    delete process.env.GITHUB_TOKEN;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalToken;
    }
  });

  it("merges /releases/latest with /releases list so stable survives 30+ betas", async () => {
    process.env.GITHUB_TOKEN = "ghp_test_token";
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer ghp_test_token");
      expect(init?.cache).toBe("no-store");

      if (String(url) === GITHUB_RELEASES_API) {
        return new Response(
          JSON.stringify([
            { tag_name: "1.5.0-beta.35", prerelease: true },
            { tag_name: "1.5.0-beta.34", prerelease: true },
          ]),
          { status: 200 }
        );
      }
      if (String(url) === GITHUB_LATEST_RELEASE_API) {
        return new Response(JSON.stringify({ tag_name: "v1.4.0", prerelease: false }), {
          status: 200,
        });
      }
      return new Response("Not Found", { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const releases = await fetchGitHubReleases();
    expect(releases?.map((r) => r.tag_name)).toEqual(["v1.4.0", "1.5.0-beta.35", "1.5.0-beta.34"]);
    expect(getLastKnownReleases()?.length).toBe(3);

    const summary = summarizeReleaseChannels(releases ?? []);
    expect(summary.stable.tag).toBe("v1.4.0");
    expect(summary.beta.tag).toBe("1.5.0-beta.35");
    expect(summary.hasActiveBeta).toBe(true);
  });

  it("preserves last-known-good releases and stars when GitHub rate-limits later calls", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        if (String(url) === GITHUB_RELEASES_API) {
          return new Response(JSON.stringify([{ tag_name: "v1.4.0", prerelease: false }]), {
            status: 200,
          });
        }
        if (String(url) === GITHUB_LATEST_RELEASE_API) {
          return new Response(JSON.stringify({ tag_name: "v1.4.0", prerelease: false }), {
            status: 200,
          });
        }
        if (String(url) === GITHUB_REPO_API) {
          return new Response(JSON.stringify({ stargazers_count: 42 }), { status: 200 });
        }
        return new Response("Not Found", { status: 404 });
      })
    );

    expect((await fetchGitHubReleases())?.map((r) => r.tag_name)).toEqual(["v1.4.0"]);
    expect(await fetchGitHubStars()).toBe(42);

    // Simulate subsequent GitHub 403 rate limit
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("rate limit exceeded", { status: 403 }))
    );

    expect(await fetchGitHubReleases()).toBeNull();
    expect(await fetchGitHubStars()).toBeNull();
    expect(getLastKnownReleases()?.map((r) => r.tag_name)).toEqual(["v1.4.0"]);
    expect(getLastKnownStars()).toBe(42);
  });
});

describe("releaseCacheHeaders & noStoreHeaders", () => {
  it("forces browser revalidation while caching at Vercel and standard CDNs", () => {
    expect(RELEASES_REVALIDATE_SECONDS).toBe(900);
    expect(releaseCacheHeaders()).toEqual({
      "Cache-Control": "public, max-age=0, must-revalidate",
      "CDN-Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
      "Vercel-CDN-Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
    });
  });

  it("supports custom TTLs when requested", () => {
    expect(releaseCacheHeaders(60, 120)).toEqual({
      "Cache-Control": "public, max-age=0, must-revalidate",
      "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      "Vercel-CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
    });
  });

  it("disables browser and CDN caching for degraded responses", () => {
    expect(noStoreHeaders()).toEqual({
      "Cache-Control": "no-store, max-age=0",
      "CDN-Cache-Control": "no-store",
      "Vercel-CDN-Cache-Control": "no-store",
    });
  });
});
