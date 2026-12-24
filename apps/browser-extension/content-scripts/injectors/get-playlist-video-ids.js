(function () {
  const VALID_ID = /^[\w-]{11}$/;
  const seen = new Set();
  const items = [];

  function extractVideoIdFromHref(href) {
    if (!href) return "";
    const watch = href.match(/[?&]v=([\w-]{11})(?:[&#]|$)/);
    if (watch) return watch[1];
    const shorts = href.match(/\/shorts\/([\w-]{11})(?:[/?#]|$)/);
    if (shorts) return shorts[1];
    return "";
  }

  function pushItem(id, title, channel, durationLabel) {
    if (!VALID_ID.test(id) || seen.has(id)) return;
    seen.add(id);
    items.push({
      id,
      title: (title || "").trim(),
      channel: (channel || "").trim(),
      durationLabel: (durationLabel || "").trim(),
    });
  }

  // Pass 1: Desktop & mobile playlist item renderers (both /playlist?list=... and /watch?...&list=...)
  const renderers = document.querySelectorAll(
    [
      "ytd-playlist-video-renderer",
      "ytd-playlist-panel-video-renderer",
      "ytd-playlist-video-list-renderer yt-lockup-view-model",
      "ytd-playlist-panel-renderer yt-lockup-view-model",
      "ytm-playlist-video-renderer",
      "ytm-playlist-panel-video-renderer",
    ].join(", ")
  );

  for (const el of renderers) {
    const link = el.querySelector(
      'a#thumbnail[href], a#video-title[href], a.ytd-playlist-video-renderer[href], a[href*="/watch"], a[href*="/shorts/"]'
    );
    const id = extractVideoIdFromHref(link ? link.getAttribute("href") : "");
    if (!id) continue;

    const titleEl = el.querySelector(
      "#video-title, h3, .compact-media-item-headline, .yt-lockup-metadata-view-model__title"
    );
    const channelEl = el.querySelector(
      "#text.ytd-channel-name, #channel-name #text, ytd-channel-name a, .compact-media-item-byline"
    );
    const timeEl = el.querySelector(
      "span.ytd-thumbnail-overlay-time-status-renderer, #text.ytd-thumbnail-overlay-time-status-renderer, badge-shape .badge-shape-wiz__text, .yt-badge-shape__text, .thumbnail-overlay-badge-shape"
    );

    pushItem(
      id,
      titleEl ? titleEl.textContent : "",
      channelEl ? channelEl.textContent : "",
      timeEl ? timeEl.textContent : ""
    );
  }

  // Pass 2: Scoped link scan on dedicated /playlist pages if YouTube changed renderer tag names
  if (items.length === 0 && location.pathname.startsWith("/playlist")) {
    const container =
      document.querySelector(
        'ytd-playlist-video-list-renderer, ytd-browse[page-subtype="playlist"], ytm-playlist-video-list-renderer, main, #primary'
      ) || document.body;
    const links = container ? container.querySelectorAll('a[href*="v="][href*="list="]') : [];
    for (const a of links) {
      const id = extractVideoIdFromHref(a.getAttribute("href") || "");
      if (!id) continue;
      const title = a.getAttribute("title") || a.textContent || "";
      pushItem(id, title, "", "");
    }
  }

  // Pass 3: Inline ytInitialData script fallback when items have not yet hydrated in the DOM
  if (items.length === 0) {
    const readText = (node) => {
      if (!node) return "";
      if (typeof node === "string") return node.trim();
      if (typeof node.simpleText === "string") return node.simpleText.trim();
      if (Array.isArray(node.runs))
        return node.runs
          .map((r) => r?.text || "")
          .join("")
          .trim();
      return "";
    };
    const sliceJson = (text, open) => {
      let depth = 0;
      let inStr = false;
      let esc = false;
      for (let i = open; i < text.length; i += 1) {
        const ch = text[i];
        if (inStr) {
          if (esc) esc = false;
          else if (ch === "\\") esc = true;
          else if (ch === '"') inStr = false;
          continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === "{") depth += 1;
        else if (ch === "}") {
          depth -= 1;
          if (depth === 0) return text.slice(open, i + 1);
        }
      }
      return null;
    };

    for (const script of document.scripts || []) {
      const txt = script.textContent || "";
      const m = txt.match(/(?:var\s+ytInitialData|window\[["']ytInitialData["']\])\s*=\s*/);
      if (!m) continue;
      const open = txt.indexOf("{", (m.index || 0) + m[0].length);
      const raw = open >= 0 ? sliceJson(txt, open) : null;
      if (!raw) continue;
      try {
        const stack = [JSON.parse(raw)];
        let steps = 0;
        while (stack.length > 0 && steps < 40000) {
          const cur = stack.pop();
          steps += 1;
          if (!cur || typeof cur !== "object") continue;
          if (Array.isArray(cur)) {
            for (let i = cur.length - 1; i >= 0; i -= 1) stack.push(cur[i]);
            continue;
          }
          const r = cur.playlistVideoRenderer || cur.playlistPanelVideoRenderer;
          if (r && typeof r.videoId === "string") {
            pushItem(
              r.videoId,
              readText(r.title),
              readText(r.shortBylineText) || readText(r.longBylineText),
              readText(r.lengthText)
            );
            continue;
          }
          for (const k of Object.keys(cur)) {
            if (cur[k] && typeof cur[k] === "object") stack.push(cur[k]);
          }
        }
      } catch {
        /* ignore malformed script block */
      }
      if (items.length > 0) break;
    }
  }

  return items;
})();
