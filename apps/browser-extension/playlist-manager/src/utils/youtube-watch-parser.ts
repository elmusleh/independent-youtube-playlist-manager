import type { UnavailableReasonKind } from "../types/model.js";
import { secsToISO } from "../services/schema-normalizer.js";
import { classifyPlayability, formatUnavailableInfo } from "./youtube-playability.js";

export { classifyPlayability, formatUnavailableInfo };
export type { PlayabilityClassification, UnavailableDisplayInfo } from "./youtube-playability.js";

export interface WatchPageParsedMeta {
  title: string;
  channel: string;
  duration: string;
  lengthSeconds: number;
  viewCount?: number;
  publishedAt?: string;
  isPrivate?: boolean;
  isDeleted?: boolean;
  isBroken?: boolean;
  isLive?: boolean;
  isShort?: boolean;
  isUnavailable?: boolean;
  unavailableReason?: UnavailableReasonKind;
  statusDetail?: string;
  /** True when fetching with user cookies (`credentials: "include"`) may unlock metadata. */
  retryWithCredentials?: boolean;
}

/**
 * Extracts a balanced `{ ... }` JSON object literal starting immediately after
 * `marker` in `source`, properly skipping strings and escaped quotes.
 */
export function extractJsonObjectAfter(source: string, marker: string): string | null {
  const idx = source.indexOf(marker);
  if (idx === -1) return null;
  let pos = idx + marker.length;
  while (pos < source.length && /\s/.test(source[pos])) pos++;
  if (source[pos] !== "{") return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = pos; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return source.slice(pos, i + 1);
    }
  }
  return null;
}

function extractSubreason(playabilityStatus: any): string {
  const err = playabilityStatus?.errorScreen?.playerErrorMessageRenderer;
  if (!err) return "";
  if (typeof err.subreason?.simpleText === "string") return err.subreason.simpleText;
  if (Array.isArray(err.subreason?.runs)) {
    return err.subreason.runs.map((r: any) => r?.text || "").join("");
  }
  return "";
}

const HTML_ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
  "&apos;": "'",
  "&lt;": "<",
  "&gt;": ">",
};

function decodeHtmlEntities(str: string): string {
  return str.replace(
    /&(?:amp|quot|#39|#x27|apos|lt|gt);/gi,
    (entity) => HTML_ENTITY_MAP[entity.toLowerCase()] ?? entity
  );
}

function readMetaTag(html: string, attr: string, value: string): string {
  const re1 = new RegExp(
    `<(?:meta|link)[^>]*\\b${attr}=["']${value}["'][^>]*\\bcontent=["']([^"']+)["']`,
    "i"
  );
  const m1 = html.match(re1);
  if (m1?.[1]) return decodeHtmlEntities(m1[1].trim());
  const re2 = new RegExp(
    `<(?:meta|link)[^>]*\\bcontent=["']([^"']+)["'][^>]*\\b${attr}=["']${value}["']`,
    "i"
  );
  const m2 = html.match(re2);
  return m2?.[1] ? decodeHtmlEntities(m2[1].trim()) : "";
}

function playerResponseToMeta(data: any): WatchPageParsedMeta | null {
  if (!data || typeof data !== "object") return null;
  const details = data.videoDetails;
  const micro = data.microformat?.playerMicroformatRenderer;
  const playability = data.playabilityStatus;

  const title = (details?.title || micro?.title?.simpleText || "").trim();
  const channel = (details?.author || micro?.ownerChannelName || "").trim();
  const lengthSeconds = parseInt(details?.lengthSeconds || micro?.lengthSeconds || "0", 10) || 0;
  const isLive = Boolean(
    details?.isLiveContent === true || details?.liveBroadcastDetails || micro?.liveBroadcastDetails
  );
  const isShort = Boolean(details?.isShorts === true || micro?.pageType === "WEB_PAGE_TYPE_SHORTS");
  const hasUsableDetails = Boolean(title) && (lengthSeconds > 0 || isLive);

  const classified = classifyPlayability(
    playability?.status,
    playability?.reason,
    extractSubreason(playability),
    hasUsableDetails
  );

  const retryWithCredentials =
    classified.reasonKind === "age_restricted" ||
    classified.reasonKind === "members_only" ||
    classified.reasonKind === "bot_blocked";

  if (!title && !channel && !classified.isTerminal && !classified.reasonKind) return null;

  const duration = isLive ? "LIVE" : lengthSeconds > 0 ? secsToISO(lengthSeconds) : "";
  const rawViews = details?.viewCount ?? micro?.viewCount;
  const parsedViews = rawViews !== undefined ? parseInt(String(rawViews), 10) : NaN;

  return {
    title,
    channel,
    duration,
    lengthSeconds,
    viewCount: Number.isFinite(parsedViews) ? parsedViews : undefined,
    publishedAt: micro?.publishDate || micro?.uploadDate,
    isPrivate: classified.isPrivate,
    isDeleted: classified.isDeleted,
    isBroken: classified.isBroken,
    isLive,
    isShort,
    isUnavailable: classified.isUnavailable,
    unavailableReason: hasUsableDetails ? undefined : classified.reasonKind,
    statusDetail: hasUsableDetails ? undefined : classified.statusDetail,
    retryWithCredentials: !hasUsableDetails && retryWithCredentials,
  };
}

/**
 * Parses YouTube `/watch?v=...` HTML for `ytInitialPlayerResponse` and
 * falls back to `<meta>` / `<link>` microdata tags when player JSON is absent.
 */
export function parseWatchPageHtml(html: string): WatchPageParsedMeta | null {
  if (!html || typeof html !== "string") return null;

  for (const marker of ["var ytInitialPlayerResponse =", "ytInitialPlayerResponse ="]) {
    const rawJson = extractJsonObjectAfter(html, marker);
    if (!rawJson) continue;
    try {
      const meta = playerResponseToMeta(JSON.parse(rawJson));
      if (meta) return meta;
    } catch {
      /* continue to fallback */
    }
  }

  const title = readMetaTag(html, "name", "title") || readMetaTag(html, "property", "og:title");
  const channel = readMetaTag(html, "itemprop", "name");
  const duration = readMetaTag(html, "itemprop", "duration");
  const viewsStr = readMetaTag(html, "itemprop", "interactionCount");
  const publishedAt =
    readMetaTag(html, "itemprop", "datePublished") || readMetaTag(html, "itemprop", "uploadDate");

  if (!title && !duration) return null;
  const parsedViews = viewsStr ? parseInt(viewsStr, 10) : NaN;

  return {
    title: title || "",
    channel: channel || "",
    duration: duration || "",
    lengthSeconds: 0,
    viewCount: Number.isFinite(parsedViews) ? parsedViews : undefined,
    publishedAt: publishedAt || undefined,
    isPrivate: false,
    isDeleted: false,
    isBroken: false,
    isLive: false,
  };
}

/**
 * Parses YouTube `/embed/{id}` HTML, supporting both `ytInitialPlayerResponse`
 * and `embedded_player_response` inside `PLAYER_VARS`.
 */
export function parseEmbedPageHtml(html: string): WatchPageParsedMeta | null {
  if (!html || typeof html !== "string") return null;

  const direct = parseWatchPageHtml(html);
  if (direct) return direct;

  const match = html.match(/"embedded_player_response"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  if (match?.[1]) {
    try {
      const embedded = JSON.parse(JSON.parse(`"${match[1]}"`));
      const overlay = embedded?.previewPlayabilityStatus;
      const preview = embedded?.embedPreview?.thumbnailPreviewRenderer;
      const details = preview?.title?.runs?.[0]?.text || "";
      const channel =
        preview?.videoDetails?.embeddedPlayerOverlayVideoDetailsRenderer?.expandedRenderer
          ?.embeddedPlayerOverlayVideoDetailsExpandedRenderer?.title?.runs?.[0]?.text || "";
      const durSec = Number(preview?.videoDurationSeconds) || 0;
      const hasDetails = Boolean(details) && durSec > 0;
      const classified = classifyPlayability(
        overlay?.status,
        overlay?.reason,
        extractSubreason(overlay),
        hasDetails
      );
      if (details || classified.reasonKind) {
        return {
          title: details,
          channel,
          duration: durSec > 0 ? secsToISO(durSec) : "",
          lengthSeconds: durSec,
          isPrivate: classified.isPrivate,
          isDeleted: classified.isDeleted,
          isBroken: classified.isBroken,
          isLive: false,
          isUnavailable: classified.isUnavailable,
          unavailableReason: hasDetails ? undefined : classified.reasonKind,
          statusDetail: hasDetails ? undefined : classified.statusDetail,
        };
      }
    } catch {
      /* ignore malformed embed payload */
    }
  }
  return null;
}
