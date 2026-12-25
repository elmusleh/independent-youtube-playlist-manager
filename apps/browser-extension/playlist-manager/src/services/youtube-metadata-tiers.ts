import { parseEmbedPageHtml, parseWatchPageHtml } from "../utils/youtube-watch-parser.js";

/**
 * Tier 3: YouTube Embed Headless Parser (/embed/{id})
 * Extracts ytInitialPlayerResponse or embedded_player_response JSON.
 */
export async function fetchEmbedPageMetadata(videoId: string) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`https://www.youtube.com/embed/${videoId}`, {
      signal: controller.signal,
      credentials: "omit",
      headers: { "Accept-Language": "en-US,en;q=0.9" },
    });
    clearTimeout(timeoutId);
    if (!res.ok || res.status === 401 || res.status === 403 || res.status === 429) return null;
    const html = await res.text();
    const parsed = parseEmbedPageHtml(html);
    if (parsed && (parsed.title || parsed.unavailableReason)) return parsed;
  } catch {
    /* ignore and fallback */
  }
  return null;
}

/**
 * Tier 3b: Direct YouTube Watch Page HTML Parser (/watch?v={id})
 * Resolves embed-disabled videos and captures exact YouTube playability reasons.
 * Retries once with browser credentials for age-restricted/members-only videos.
 */
export async function fetchWatchPageMetadata(videoId: string) {
  const fetchWatch = async (credentials: RequestCredentials) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(`https://www.youtube.com/watch?v=${videoId}&hl=en`, {
        signal: controller.signal,
        credentials,
        headers: { "Accept-Language": "en-US,en;q=0.9" },
      });
      if (!res.ok || res.status === 429) return null;
      return parseWatchPageHtml(await res.text());
    } catch {
      return null;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const anon = await fetchWatch("omit");
  if (anon && !anon.retryWithCredentials) return anon;

  if (anon?.retryWithCredentials) {
    const authed = await fetchWatch("include");
    if (authed && authed.title) return authed;
    return authed || anon;
  }
  return null;
}

/**
 * Tier 4: Direct Official YouTube oEmbed API (/oembed)
 * Official, fast, unauthenticated Google endpoint guaranteeing title & channel.
 */
export async function fetchOEmbedMetadata(videoId: string) {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
      { signal: controller.signal, credentials: "omit" }
    );
    clearTimeout(timeoutId);

    // oEmbed 404/410 is a strong indicator the video is gone. 400/401/403/429
    // can happen for embed-disabled, age-gated, or rate-limited videos, so keep
    // those retryable for the Watch Page / other tiers.
    if (res.status === 404 || res.status === 410) {
      return {
        title: "",
        channel: "",
        duration: "",
        lengthSeconds: 0,
        viewCount: undefined,
        publishedAt: undefined,
        isPrivate: false,
        isDeleted: false,
        isBroken: false,
        isLive: false,
        isUnavailable: true,
        unavailableReason: "deleted" as const,
        statusDetail: `Video not found on YouTube (oEmbed HTTP ${res.status})`,
      };
    }
    if (
      !res.ok ||
      res.status === 400 ||
      res.status === 401 ||
      res.status === 403 ||
      res.status === 429
    ) {
      return null;
    }
    const json = await res.json();
    if (json && json.title) {
      return {
        title: json.title,
        channel: json.author_name || "",
        duration: "",
        lengthSeconds: 0,
        viewCount: undefined,
        publishedAt: undefined,
        isPrivate: false,
        isDeleted: false,
        isBroken: false,
        isLive: false,
      };
    }
  } catch {
    /* ignore */
  }
  return null;
}

/**
 * Bounded worker pool for batch metadata scraping (avoids tripping YouTube's
 * bot-verification wall with 25×5 simultaneous requests).
 */
export async function runWithConcurrency<T>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<void>
): Promise<void> {
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const item = items[cursor++];
      await fn(item);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
}
