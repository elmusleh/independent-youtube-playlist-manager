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
  /** True only when a published prerelease is strictly newer than the latest stable release. */
  hasActiveBeta: boolean;
  /** Cached GitHub repository star count, or null if unavailable. */
  stars: number | null;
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

export const FALLBACK_STABLE_TAG = "v1.4.0";
export const REPO_RELEASES_URL =
  "https://github.com/elmusleh/independent-youtube-playlist-manager/releases";
export const GITHUB_REPO_API =
  "https://api.github.com/repos/elmusleh/independent-youtube-playlist-manager";
export const GITHUB_RELEASES_API = `${GITHUB_REPO_API}/releases?per_page=15`;
export const RELEASES_REVALIDATE_SECONDS = 300;
export const FIREFOX_BETA_GECKO_ID = "independent-yt-playlist-manager-beta@elmusleh.github.io";

interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  prerelease: number | null;
}

function parseReleaseTag(tag: string | null | undefined): ParsedSemver | null {
  if (!tag) return null;
  const clean = tag.trim().replace(/^v/i, "");
  const m = clean.match(/^(\d+)\.(\d+)\.(\d+)(?:-beta\.(\d+))?$/i);
  if (!m) return null;
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    prerelease: m[4] !== undefined ? Number(m[4]) : null,
  };
}

/**
 * Returns true only when `betaTag` is strictly newer than `stableTag` under semver precedence.
 * For example, `1.4.0-beta.34` is newer than `v1.3.0`, older than `v1.4.0`, and `1.5.0-beta.1` is newer than `v1.4.0`.
 */
export function isBetaNewerThanStable(
  betaTag: string | null | undefined,
  stableTag: string | null | undefined
): boolean {
  const beta = parseReleaseTag(betaTag);
  if (!beta) return false;
  const stable = parseReleaseTag(stableTag);
  if (!stable) return true;

  if (beta.major !== stable.major) return beta.major > stable.major;
  if (beta.minor !== stable.minor) return beta.minor > stable.minor;
  if (beta.patch !== stable.patch) return beta.patch > stable.patch;

  if (stable.prerelease === null) return false;
  if (beta.prerelease === null) return true;
  return beta.prerelease > stable.prerelease;
}

function githubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "IYPM-Web-Portal",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

/**
 * Build response cache headers for release metadata endpoints:
 * - Browsers always revalidate (`max-age=0, must-revalidate`) so stale release versions aren't held locally.
 * - Vercel / CDN edge caches responses briefly (`s-maxage` + `stale-while-revalidate`).
 */
export function releaseCacheHeaders(
  sMaxAge = RELEASES_REVALIDATE_SECONDS,
  staleWhileRevalidate = sMaxAge * 2
): Record<string, string> {
  return {
    "Cache-Control": "public, max-age=0, must-revalidate",
    "CDN-Cache-Control": `public, s-maxage=${sMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`,
  };
}

/** Fetch recent GitHub releases with optional GITHUB_TOKEN auth to avoid unauthenticated rate limits. */
export async function fetchGitHubReleases(): Promise<GitHubReleaseItem[] | null> {
  const res = await fetch(GITHUB_RELEASES_API, {
    headers: githubHeaders(),
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as GitHubReleaseItem[];
}

/** Fetch GitHub repository star count server-side to avoid client-side API rate limits. */
export async function fetchGitHubStars(): Promise<number | null> {
  try {
    const res = await fetch(GITHUB_REPO_API, {
      headers: githubHeaders(),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { stargazers_count?: unknown };
    return typeof data?.stargazers_count === "number" ? data.stargazers_count : null;
  } catch {
    return null;
  }
}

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
export function summarizeReleaseChannels(
  releases: GitHubReleaseItem[],
  stars: number | null = null
): ReleaseChannelsSummary {
  const published = (releases || []).filter((r) => !r.draft && typeof r.tag_name === "string");
  const stableRel = published.find((r) => !r.prerelease);
  const betaRel = published.find((r) => r.prerelease);

  const stableTag = stableRel?.tag_name || FALLBACK_STABLE_TAG;
  const betaTag = betaRel?.tag_name || null;
  const hasActiveBeta = Boolean(betaRel && isBetaNewerThanStable(betaTag, stableTag));

  const betaAssets = betaRel?.assets;
  return {
    hasActiveBeta,
    stars,
    stable: {
      tag: stableTag,
      publishedAt: stableRel?.published_at || null,
      releaseUrl: stableRel?.html_url || `${REPO_RELEASES_URL}/latest`,
    },
    beta: {
      tag: betaTag,
      numericVersion: betaTagToNumericVersion(betaTag),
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
