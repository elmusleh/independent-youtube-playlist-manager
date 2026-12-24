// @ts-check
import {
  tabsForScope,
  youtubeTabs,
  parseYouTubeVideoId,
  getTabUrl,
  sameTabPage,
} from "../shared/tab-selection.js";
import { scopeAliases } from "../shared/quick-add.js";

/** @param {browser.tabs.Tab | import("../shared/protocol-contracts.js").SourceAnchor | undefined} tab */
export function requireAnchor(tab) {
  const url = getTabUrl(tab);
  if (
    !tab ||
    !Number.isInteger(tab.id) ||
    typeof url !== "string" ||
    !Number.isInteger(tab.windowId)
  )
    throw new Error("The source tab is unavailable.");
  if (tab.id === undefined || tab.windowId === undefined)
    throw new Error("The source tab has no identity.");
  return { ...tab, id: tab.id, url, windowId: tab.windowId };
}

/** @param {string} scope @param {import("../shared/protocol-contracts.js").SourceAnchor} anchor
 * @returns {Promise<Array<{id: string, tab: browser.tabs.Tab}> & {skipped: number}>} */
export async function collectTabs(scope, anchor) {
  if (!anchor || anchor.incognito) throw new Error("Capturing from private windows is disabled.");
  const normalized = scopeAliases[scope] || scope;
  const live = await browser.tabs.get(anchor.id).catch(() => null);
  const liveUrl = getTabUrl(live);
  if (
    !live ||
    live.incognito ||
    live.windowId !== anchor.windowId ||
    (normalized === "current" && !sameTabPage(liveUrl, anchor.url))
  )
    throw new Error("The clicked tab changed or closed. Open the menu again.");
  const tabs = await browser.tabs.query(
    normalized === "all" ? { windowType: "normal" } : { windowId: anchor.windowId }
  );
  const scoped = tabsForScope(normalized, { ...anchor, url: liveUrl, index: live.index }, tabs);
  const videos = youtubeTabs(scoped);
  return Object.assign(videos, { skipped: scoped.length - videos.length });
}

/** @param {import("../shared/protocol-contracts.js").TabSnapshot[]} tabs @param {string[]} addedIds */
export async function closeSavedTabs(tabs, addedIds) {
  const added = new Set(addedIds);
  for (const original of tabs || []) {
    const originalUrl = getTabUrl(original);
    if (original.pinned || original.incognito || !originalUrl) continue;
    const videoId = parseYouTubeVideoId(originalUrl);
    if (!videoId || !added.has(videoId)) continue;
    try {
      const current = await browser.tabs.get(original.id);
      if (
        !current.pinned &&
        !current.incognito &&
        sameTabPage(getTabUrl(current), originalUrl) &&
        current.windowId === original.windowId
      )
        await browser.tabs.remove(original.id);
    } catch {
      /* Closed, moved or no longer accessible: leave it alone. */
    }
  }
}

/** Verify a runtime message sender is the extension's popup page (ignoring query/hash).
 * @param {browser.runtime.MessageSender} sender */
export function isPopupSender(sender) {
  if (!sender?.url) return false;
  try {
    const popupUrl = new URL(browser.runtime.getURL("/popup/popup.html"));
    const senderUrl = new URL(sender.url);
    return senderUrl.origin === popupUrl.origin && senderUrl.pathname === popupUrl.pathname;
  } catch {
    return false;
  }
}
