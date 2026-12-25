import { scopeAliases } from "./quick-add.js";

/** Return the best available URL for a browser tab, including unloaded/discarded tabs. */
export function getTabUrl(tab) {
  if (!tab) return "";
  if (typeof tab.url === "string" && /^https?:\/\//i.test(tab.url)) return tab.url;
  if (typeof tab.pendingUrl === "string" && /^https?:\/\//i.test(tab.pendingUrl))
    return tab.pendingUrl;
  return typeof tab.url === "string" ? tab.url : "";
}

/** Return the YouTube video id for a URL, or null for non-video pages. */
export function parseYouTubeVideoId(url, depth = 0) {
  if (!url || depth > 2) return null;
  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) return null;
    const host = parsed.hostname.toLowerCase();
    if (host === "consent.youtube.com") {
      const target = parsed.searchParams.get("continue");
      return target ? parseYouTubeVideoId(target, depth + 1) : null;
    }
    const isNoCookie = host === "youtube-nocookie.com" || host === "www.youtube-nocookie.com";
    const isYouTube = host === "youtube.com" || host.endsWith(".youtube.com");
    if (host !== "youtu.be" && !isYouTube && !isNoCookie) return null;
    if (isYouTube && parsed.pathname === "/attribution_link") {
      const u = parsed.searchParams.get("u");
      if (!u) return null;
      return parseYouTubeVideoId(new URL(u, "https://www.youtube.com").toString(), depth + 1);
    }
    let id = null;
    if (host === "youtu.be") {
      id = parsed.pathname.match(/^\/([\w-]{11})\/?$/)?.[1] ?? null;
    } else if (isNoCookie) {
      id = parsed.pathname.match(/^\/embed\/([\w-]{11})\/?$/)?.[1] ?? null;
    } else if (parsed.pathname === "/watch" || parsed.pathname === "/watch/") {
      id = parsed.searchParams.get("v")?.trim() ?? null;
    } else {
      id = parsed.pathname.match(/^\/(?:shorts|live|embed|v|watch)\/([\w-]{11})\/?$/)?.[1] ?? null;
    }
    return typeof id === "string" && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

/** Resolve the tabs represented by a native context-menu or popup scope. */
export function tabsForScope(scope, anchor, tabs) {
  if (
    !anchor ||
    anchor.incognito ||
    !Number.isInteger(anchor.id) ||
    !Number.isInteger(anchor.windowId)
  )
    return [];
  const normalizedScope = scopeAliases[scope] || scope;
  const ordered = tabs
    .filter((tab) => !tab.incognito)
    .sort((a, b) => {
      if (a.windowId === b.windowId) return (a.index ?? 0) - (b.index ?? 0);
      if (a.windowId === anchor.windowId) return -1;
      if (b.windowId === anchor.windowId) return 1;
      return a.windowId - b.windowId;
    });
  const anchorId = anchor?.id;
  const windowId = anchor?.windowId;
  if (normalizedScope === "current") return anchor ? [anchor] : [];
  if (normalizedScope === "selected") {
    if (!anchor.highlighted) return [anchor];
    const selected = ordered.filter((tab) => tab.highlighted && tab.windowId === windowId);
    return selected.length ? selected : anchor ? [anchor] : [];
  }
  if (normalizedScope === "left" || normalizedScope === "right") {
    const inWindow = ordered.filter((tab) => tab.windowId === windowId);
    const position = inWindow.findIndex((tab) => tab.id === anchorId);
    if (position < 0) return [];
    return normalizedScope === "left" ? inWindow.slice(0, position) : inWindow.slice(position + 1);
  }
  if (normalizedScope === "window") return ordered.filter((tab) => tab.windowId === windowId);
  if (normalizedScope === "other")
    return ordered.filter((tab) => tab.windowId === windowId && tab.id !== anchorId);
  return normalizedScope === "all" ? ordered : [];
}

export function youtubeTabs(tabs) {
  const seen = new Set();
  return tabs.flatMap((tab) => {
    if (tab.incognito) return [];
    const id = parseYouTubeVideoId(getTabUrl(tab));
    if (!id || seen.has(id)) return [];
    seen.add(id);
    return [{ id, tab }];
  });
}

/** True when two URLs refer to the same video or page (ignoring hash / YT playback params). */
export function sameTabPage(a, b) {
  if (a === b) return true;
  const va = parseYouTubeVideoId(a);
  if (va && va === parseYouTubeVideoId(b)) return true;
  try {
    const ua = new URL(a);
    const ub = new URL(b);
    return ua.origin === ub.origin && ua.pathname === ub.pathname && ua.search === ub.search;
  } catch {
    return false;
  }
}
