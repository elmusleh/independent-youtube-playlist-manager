// @ts-check
/**
 * Shared helpers for detecting YouTube playlist pages (including `/playlist?list=...`
 * when no video is playing) and extracting video IDs + metadata from `ytInitialData`
 * when DOM scraping returns empty or partial results.
 */

const VALID_VIDEO_ID = /^[\w-]{11}$/;
const VALID_PLAYLIST_ID = /^[\w-]{2,128}$/;

/**
 * @typedef {{ id: string, title: string, channel: string, durationLabel: string }} ScrapedPlaylistItem
 */

/**
 * Extract a YouTube playlist `list=` ID from a tab URL (works for `/playlist?list=...`,
 * `/watch?v=...&list=...`, desktop, `m.youtube.com`, and `music.youtube.com`).
 * @param {string | undefined | null} rawUrl
 * @returns {string | null}
 */
export function extractYouTubePlaylistId(rawUrl) {
  if (typeof rawUrl !== "string" || !rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    const isYT = host === "youtube.com" || host.endsWith(".youtube.com") || host === "youtu.be";
    if (!isYT) return null;
    const listId = url.searchParams.get("list");
    if (!listId || !VALID_PLAYLIST_ID.test(listId)) return null;
    return listId;
  } catch {
    return null;
  }
}

/**
 * Clean a YouTube tab or playlist header title into a user-friendly playlist name.
 * @param {string | undefined | null} rawTitle
 * @param {string} [fallback]
 * @returns {string}
 */
export function cleanYouTubePlaylistTitle(rawTitle, fallback = "Saved YouTube playlist") {
  const cleaned = String(rawTitle || "")
    .replace(/^\(\d+\)\s+/, "")
    .replace(/\s*-\s*YouTube(?:\s+Music)?\s*$/i, "")
    .trim();
  return cleaned || fallback;
}

/** @param {any} node @returns {string} */
function readYtText(node) {
  if (!node) return "";
  if (typeof node === "string") return node.trim();
  if (typeof node.simpleText === "string") return node.simpleText.trim();
  if (typeof node.content === "string") return node.content.trim();
  if (Array.isArray(node.runs)) {
    return node.runs
      .map((r) => (typeof r?.text === "string" ? r.text : ""))
      .join("")
      .trim();
  }
  return "";
}

/**
 * Normalize legacy `string[]` or `{ id, title, channel, durationLabel }[]` results
 * into deduplicated items with valid 11-character video IDs.
 * @param {unknown} rawResult
 * @returns {ScrapedPlaylistItem[]}
 */
export function normalizeScrapedPlaylistItems(rawResult) {
  if (!Array.isArray(rawResult)) return [];
  /** @type {ScrapedPlaylistItem[]} */
  const out = [];
  const seen = new Set();
  for (const entry of rawResult) {
    const id = typeof entry === "string" ? entry : typeof entry?.id === "string" ? entry.id : "";
    if (!VALID_VIDEO_ID.test(id) || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      title:
        typeof entry === "object" && entry && typeof entry.title === "string"
          ? entry.title.trim()
          : "",
      channel:
        typeof entry === "object" && entry && typeof entry.channel === "string"
          ? entry.channel.trim()
          : "",
      durationLabel:
        typeof entry === "object" && entry && typeof entry.durationLabel === "string"
          ? entry.durationLabel.trim()
          : "",
    });
  }
  return out;
}

/**
 * Extract playlist title and video items from a parsed `ytInitialData` object.
 * Handles desktop `playlistVideoRenderer`, watch-panel `playlistPanelVideoRenderer`,
 * and YouTube's newer `lockupViewModel` structures.
 * @param {any} data
 * @returns {{ title: string, videos: ScrapedPlaylistItem[] }}
 */
export function extractPlaylistVideosFromInitialData(data) {
  /** @type {ScrapedPlaylistItem[]} */
  const videos = [];
  const seen = new Set();
  let title = "";

  if (!data || typeof data !== "object") return { title, videos };

  title =
    readYtText(data?.metadata?.playlistMetadataRenderer?.title) ||
    readYtText(data?.header?.playlistHeaderRenderer?.title) ||
    readYtText(data?.header?.pageHeaderRenderer?.pageTitle) ||
    "";

  /** @type {any[]} */
  const stack = [data];
  let visited = 0;
  const MAX_NODES = 40000;

  while (stack.length > 0 && visited < MAX_NODES) {
    const cur = stack.pop();
    visited += 1;
    if (!cur || typeof cur !== "object") continue;

    if (Array.isArray(cur)) {
      for (let i = cur.length - 1; i >= 0; i -= 1) stack.push(cur[i]);
      continue;
    }

    const renderer = cur.playlistVideoRenderer || cur.playlistPanelVideoRenderer;
    if (renderer && typeof renderer.videoId === "string" && VALID_VIDEO_ID.test(renderer.videoId)) {
      if (!seen.has(renderer.videoId)) {
        seen.add(renderer.videoId);
        videos.push({
          id: renderer.videoId,
          title: readYtText(renderer.title),
          channel: readYtText(renderer.shortBylineText) || readYtText(renderer.longBylineText),
          durationLabel: readYtText(renderer.lengthText),
        });
      }
      continue;
    }

    const lockup = cur.lockupViewModel;
    if (
      lockup &&
      lockup.contentType === "LOCKUP_CONTENT_TYPE_VIDEO" &&
      typeof lockup.contentId === "string" &&
      VALID_VIDEO_ID.test(lockup.contentId)
    ) {
      if (!seen.has(lockup.contentId)) {
        seen.add(lockup.contentId);
        const meta = lockup.metadata?.lockupMetadataViewModel;
        const row0 =
          meta?.metadata?.contentMetadataViewModel?.metadataRows?.[0]?.metadataParts?.[0];
        videos.push({
          id: lockup.contentId,
          title: readYtText(meta?.title),
          channel: readYtText(row0?.text),
          durationLabel: "",
        });
      }
      continue;
    }

    const keys = Object.keys(cur);
    for (let i = keys.length - 1; i >= 0; i -= 1) {
      const val = cur[keys[i]];
      if (val && typeof val === "object") stack.push(val);
    }
  }

  return { title, videos };
}

/**
 * Extract a balanced JSON object literal starting at `openIndex` in `text`.
 * @param {string} text
 * @param {number} openIndex
 * @returns {string | null}
 */
function sliceJsonObject(text, openIndex) {
  if (text[openIndex] !== "{") return null;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = openIndex; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) return text.slice(openIndex, i + 1);
    }
  }
  return null;
}

/**
 * Parse a YouTube `/playlist?list=...` HTML response for its `ytInitialData` playlist items.
 * @param {string} html
 * @returns {{ title: string, videos: ScrapedPlaylistItem[] }}
 */
export function parsePlaylistHtml(html) {
  if (typeof html !== "string" || !html) return { title: "", videos: [] };
  const marker = /(?:var\s+ytInitialData|window\[["']ytInitialData["']\]|ytInitialData)\s*=\s*/g;
  let match;
  while ((match = marker.exec(html))) {
    const start = html.indexOf("{", match.index + match[0].length);
    if (start < 0 || start - (match.index + match[0].length) > 16) continue;
    const rawJson = sliceJsonObject(html, start);
    if (!rawJson) continue;
    try {
      const parsed = JSON.parse(rawJson);
      const extracted = extractPlaylistVideosFromInitialData(parsed);
      if (extracted.videos.length > 0 || extracted.title) return extracted;
    } catch {
      /* try next occurrence */
    }
  }
  return { title: "", videos: [] };
}

/**
 * Fetch a YouTube playlist page directly as a zero-quota fallback when DOM scraping
 * returns no items (e.g. `/playlist?list=...` before playing a video or on redesigned DOM).
 * @param {string} playlistId
 * @returns {Promise<{ title: string, videos: ScrapedPlaylistItem[] }>}
 */
export async function fetchYouTubePlaylistPage(playlistId) {
  if (!playlistId || !VALID_PLAYLIST_ID.test(playlistId)) return { title: "", videos: [] };
  const url = `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`;
  try {
    const res = await fetch(url, { credentials: "include" });
    if (res.ok) {
      const parsed = parsePlaylistHtml(await res.text());
      if (parsed.videos.length > 0) return parsed;
    }
  } catch {
    /* retry anonymous below */
  }
  try {
    const res = await fetch(url, { credentials: "omit" });
    if (res.ok) return parsePlaylistHtml(await res.text());
  } catch {
    /* best effort */
  }
  return { title: "", videos: [] };
}
