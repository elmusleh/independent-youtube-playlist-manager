export interface GitHubReleaseAsset {
  name: string;
  browser_download_url: string;
}

export interface GitHubReleaseItem {
  tag_name: string;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string;
  html_url?: string;
  assets?: GitHubReleaseAsset[];
}

export interface ReleaseChannelsSummary {
  stable: {
    tag: string;
    publishedAt: string | null;
    releaseUrl: string;
  };
  beta: {
    tag: string | null;
    numericVersion: string | null;
    publishedAt: string | null;
    releaseUrl: string;
    firefoxXpiUrl: string | null;
    firefoxZipUrl: string | null;
    chromeZipUrl: string | null;
    edgeZipUrl: string | null;
  };
}

export const REPO_RELEASES_URL =
  "https://github.com/elmusleh/independent-youtube-playlist-manager/releases";
export const FIREFOX_BETA_GECKO_ID = "independent-yt-playlist-manager-beta@elmusleh.github.io";

/** Convert a beta tag like `1.4.0-beta.17` into the numeric Gecko manifest version `1.4.0.17`. */
export function betaTagToNumericVersion(tag: string | null): string | null {
  if (!tag) return null;
  const clean = tag.replace(/^v/, "");
  const m = clean.match(/^(\d+\.\d+\.\d+)-beta\.(\d+)$/);
  if (m) return `${m[1]}.${m[2]}`;
  return /^\d+\.\d+\.\d+(?:\.\d+)?$/.test(clean) ? clean : null;
}

function pickAsset(assets: GitHubReleaseAsset[] | undefined, matcher: RegExp): string | null {
  if (!Array.isArray(assets)) return null;
  return assets.find((a) => matcher.test(a.name))?.browser_download_url ?? null;
}

/** Summarize GitHub releases into the latest official Stable release and latest Beta prerelease. */
export function summarizeReleaseChannels(releases: GitHubReleaseItem[]): ReleaseChannelsSummary {
  const published = (releases || []).filter((r) => !r.draft && typeof r.tag_name === "string");
  const stableRel = published.find((r) => !r.prerelease);
  const betaRel = published.find((r) => r.prerelease);

  const betaAssets = betaRel?.assets;
  return {
    stable: {
      tag: stableRel?.tag_name || "v1.3.0",
      publishedAt: stableRel?.published_at || null,
      releaseUrl: stableRel?.html_url || `${REPO_RELEASES_URL}/latest`,
    },
    beta: {
      tag: betaRel?.tag_name || null,
      numericVersion: betaTagToNumericVersion(betaRel?.tag_name || null),
      publishedAt: betaRel?.published_at || null,
      releaseUrl: betaRel?.html_url || REPO_RELEASES_URL,
      firefoxXpiUrl: pickAsset(betaAssets, /\.xpi$/i),
      firefoxZipUrl:
        pickAsset(betaAssets, /firefox-beta\.zip$/i) || pickAsset(betaAssets, /firefox\.zip$/i),
      chromeZipUrl: pickAsset(betaAssets, /chrome\.zip$/i),
      edgeZipUrl: pickAsset(betaAssets, /edge\.zip$/i),
    },
  };
}
