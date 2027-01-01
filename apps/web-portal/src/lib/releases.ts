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

export interface FirefoxBetaUpdateEntry {
  version: string;
  update_link: string;
}

export const FALLBACK_STABLE_TAG = "v1.4.0";
export const REPO_RELEASES_URL =
  "https://github.com/elmusleh/independent-youtube-playlist-manager/releases";
export const GITHUB_REPO_API =
  "https://api.github.com/repos/elmusleh/independent-youtube-playlist-manager";
export const GITHUB_RELEASES_API = `${GITHUB_REPO_API}/releases?per_page=30`;
export const GITHUB_LATEST_RELEASE_API = `${GITHUB_REPO_API}/releases/latest`;
export const RELEASES_REVALIDATE_SECONDS = 900;
export const GITHUB_FETCH_TIMEOUT_MS = 5000;
export const FIREFOX_BETA_GECKO_ID = "independent-yt-playlist-manager-beta@elmusleh.github.io";

interface ParsedSemver {
  major: number;
  minor: number;
  patch: number;
  /** Precedence: alpha (1) < beta (2) < rc (3) < stable (4). */
  channelRank: number;
  prereleaseNumber: number;
}

const PRERELEASE_CHANNEL_RANK: Record<string, number> = {
  alpha: 1,
  beta: 2,
  rc: 3,
};
const STABLE_CHANNEL_RANK = 4;

let lastKnownReleases: GitHubReleaseItem[] | null = null;
let lastKnownStars: number | null = null;

function parseReleaseTag(tag: string | null | undefined): ParsedSemver | null {
  if (!tag) return null;
  const clean = tag.trim().replace(/^v/i, "");
  const m = clean.match(/^(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta|rc)(?:\.(\d+))?)?$/i);
  if (!m) return null;
  const channel = m[4]?.toLowerCase();
  return {
    major: Number(m[1]),
    minor: Number(m[2]),
    patch: Number(m[3]),
    channelRank: channel ? PRERELEASE_CHANNEL_RANK[channel] : STABLE_CHANNEL_RANK,
    prereleaseNumber: channel ? (m[5] !== undefined ? Number(m[5]) : 0) : 0,
  };
}

/**
 * Compare two release tags under semver precedence.
 * Returns > 0 if `a` is newer than `b`, < 0 if older, and 0 if equal or incomparable.
 */
export function compareReleaseTags(
  a: string | null | undefined,
  b: string | null | undefined
): number {
  const pa = parseReleaseTag(a);
  const pb = parseReleaseTag(b);
  if (!pa && !pb) return 0;
  if (pa && !pb) return 1;
  if (!pa && pb) return -1;
  if (!pa || !pb) return 0;

  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  if (pa.patch !== pb.patch) return pa.patch - pb.patch;
  if (pa.channelRank !== pb.channelRank) return pa.channelRank - pb.channelRank;
  return pa.prereleaseNumber - pb.prereleaseNumber;
}

/**
 * Returns true only when `betaTag` is strictly newer than `stableTag` under semver precedence.
 * For example, `1.4.0-beta.34` is newer than `v1.3.0`, older than `v1.4.0`, and `1.5.0-beta.1` is newer than `v1.4.0`.
 */
export function isBetaNewerThanStable(
  betaTag: string | null | undefined,
  stableTag: string | null | undefined
): boolean {
  if (!parseReleaseTag(betaTag)) return false;
  if (!parseReleaseTag(stableTag)) return true;
  return compareReleaseTags(betaTag, stableTag) > 0;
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

function fetchOptions(): RequestInit {
  const options: RequestInit = {
    headers: githubHeaders(),
    cache: "no-store",
  };
  if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
    options.signal = AbortSignal.timeout(GITHUB_FETCH_TIMEOUT_MS);
  }
  return options;
}

/**
 * Build response cache headers for healthy release metadata responses:
 * - Browsers always revalidate (`max-age=0, must-revalidate`) so stale versions aren't held locally.
 * - Vercel / CDN edge caches responses briefly (`s-maxage` + `stale-while-revalidate`) and hard-expires after.
 */
export function releaseCacheHeaders(
  sMaxAge = RELEASES_REVALIDATE_SECONDS,
  staleWhileRevalidate = sMaxAge * 2
): Record<string, string> {
  const cdnValue = `public, s-maxage=${sMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`;
  return {
    "Cache-Control": "public, max-age=0, must-revalidate",
    "CDN-Cache-Control": cdnValue,
    "Vercel-CDN-Cache-Control": cdnValue,
  };
}

/** Prevent degraded/fallback responses from ever being cached by browsers or the CDN edge. */
export function noStoreHeaders(): Record<string, string> {
  return {
    "Cache-Control": "no-store, max-age=0",
    "CDN-Cache-Control": "no-store",
    "Vercel-CDN-Cache-Control": "no-store",
  };
}

export function getLastKnownReleases(): GitHubReleaseItem[] | null {
  return lastKnownReleases;
}

export function getLastKnownStars(): number | null {
  return lastKnownStars;
}

/** Test-only helper to clear module-scoped last-known-good state between cases. */
export function resetReleaseCacheForTests(): void {
  lastKnownReleases = null;
  lastKnownStars = null;
}

function mergeReleases(
  list: GitHubReleaseItem[],
  latestStable: GitHubReleaseItem | null
): GitHubReleaseItem[] {
  const seen = new Set<string>();
  const merged: GitHubReleaseItem[] = [];
  const candidates = latestStable ? [latestStable, ...list] : list;
  for (const item of candidates) {
    if (!item || typeof item.tag_name !== "string") continue;
    if (seen.has(item.tag_name)) continue;
    seen.add(item.tag_name);
    merged.push(item);
  }
  return merged;
}

/**
 * Fetch recent GitHub releases alongside `/releases/latest` so the canonical latest
 * stable release is never pushed off page 1 even after 30+ beta releases.
 */
export async function fetchGitHubReleases(): Promise<GitHubReleaseItem[] | null> {
  const [listResult, latestResult] = await Promise.allSettled([
    fetch(GITHUB_RELEASES_API, fetchOptions()),
    fetch(GITHUB_LATEST_RELEASE_API, fetchOptions()),
  ]);

  if (listResult.status !== "fulfilled" || !listResult.value.ok) {
    return null;
  }

  const listJson = (await listResult.value.json()) as unknown;
  if (!Array.isArray(listJson)) return null;

  let latestStable: GitHubReleaseItem | null = null;
  if (latestResult.status === "fulfilled" && latestResult.value.ok) {
    const latestJson = (await latestResult.value.json()) as GitHubReleaseItem;
    if (latestJson && typeof latestJson.tag_name === "string") {
      latestStable = latestJson;
    }
  }

  const merged = mergeReleases(listJson as GitHubReleaseItem[], latestStable);
  if (merged.length > 0) {
    lastKnownReleases = merged;
  }
  return merged;
}

/** Fetch GitHub repository star count server-side to avoid client-side API rate limits. */
export async function fetchGitHubStars(): Promise<number | null> {
  try {
    const res = await fetch(GITHUB_REPO_API, fetchOptions());
    if (!res.ok) return null;
    const data = (await res.json()) as { stargazers_count?: unknown };
    if (typeof data?.stargazers_count === "number") {
      lastKnownStars = data.stargazers_count;
      return data.stargazers_count;
    }
    return null;
  } catch {
    return null;
  }
}

/** Convert a prerelease tag like `1.4.0-beta.17` into the numeric Gecko manifest version `1.4.0.17`. */
export function betaTagToNumericVersion(tag: string | null): string | null {
  if (!tag) return null;
  const clean = tag.trim().replace(/^v/i, "");
  const m = clean.match(/^(\d+\.\d+\.\d+)-(?:alpha|beta|rc)\.(\d+)$/i);
  if (m) return `${m[1]}.${m[2]}`;
  return /^\d+\.\d+\.\d+(?:\.\d+)?$/.test(clean) ? clean : null;
}

function pickAsset(assets: GitHubReleaseAsset[] | undefined, matcher: RegExp): string | null {
  if (!Array.isArray(assets)) return null;
  return assets.find((a) => matcher.test(a.name))?.browser_download_url ?? null;
}

function publishedTimeMs(item: GitHubReleaseItem): number {
  if (!item.published_at) return 0;
  const parsed = Date.parse(item.published_at);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function pickHighestRelease(items: GitHubReleaseItem[]): GitHubReleaseItem | undefined {
  let best: GitHubReleaseItem | undefined;
  for (const item of items) {
    if (!best) {
      best = item;
      continue;
    }
    const cmp = compareReleaseTags(item.tag_name, best.tag_name);
    if (cmp > 0 || (cmp === 0 && publishedTimeMs(item) > publishedTimeMs(best))) {
      best = item;
    }
  }
  return best;
}

/** Pick the highest-semver published prerelease that carries a signed `.xpi` for Firefox Beta updates. */
export function pickLatestSignedFirefoxBeta(
  releases: GitHubReleaseItem[]
): FirefoxBetaUpdateEntry | null {
  const signedPrereleases = (releases || []).filter(
    (r) =>
      !r.draft &&
      Boolean(r.prerelease) &&
      typeof r.tag_name === "string" &&
      Boolean(betaTagToNumericVersion(r.tag_name)) &&
      Boolean(pickAsset(r.assets, /\.xpi$/i))
  );
  const best = pickHighestRelease(signedPrereleases);
  if (!best) return null;
  const version = betaTagToNumericVersion(best.tag_name);
  const updateLink = pickAsset(best.assets, /\.xpi$/i);
  if (!version || !updateLink) return null;
  return { version, update_link: updateLink };
}

/** Summarize GitHub releases into the highest-semver Stable release and highest-semver Beta prerelease. */
export function summarizeReleaseChannels(
  releases: GitHubReleaseItem[],
  stars: number | null = null
): ReleaseChannelsSummary {
  const published = mergeReleases(
    (releases || []).filter((r) => !r.draft && typeof r.tag_name === "string"),
    null
  );
  const stableRel = pickHighestRelease(published.filter((r) => !r.prerelease));
  const betaRel = pickHighestRelease(published.filter((r) => Boolean(r.prerelease)));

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
