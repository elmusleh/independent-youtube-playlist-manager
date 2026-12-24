import { parseYouTubeVideoId, getTabUrl } from "../shared/tab-selection.js";
/// <reference path="../popup.d.ts" />
/// <reference path="../../playlist-manager/src/types/services.d.ts" />

/**
 * @typedef {import("webextension-polyfill").Tabs.Tab} Tab
 */

// ---------------------------------------------------------------------------
// YouTube hostname detection (single source of truth)
// ---------------------------------------------------------------------------

/**
 * Check if a hostname belongs to YouTube.
 * @param {string} hostname
 * @returns {boolean}
 */
export function isYouTubeHost(hostname) {
  const h = hostname.toLowerCase();
  return h === "youtube.com" || h.endsWith(".youtube.com") || h === "youtu.be";
}

// ---------------------------------------------------------------------------
// Active tab / YouTube detection
// ---------------------------------------------------------------------------

/**
 * Resolve the user's active webpage tab. When the popup is rendered inside a
 * normal tab (e.g. Firefox Android full-page popup), avoid picking the popup's
 * own extension tab as the anchor so left/right/current scopes still resolve
 * against the last active webpage tab.
 * @returns {Promise<Tab | undefined>}
 */
export async function getActiveTab() {
  const popupOrigin =
    typeof browser !== "undefined" && browser.runtime?.getURL
      ? browser.runtime.getURL("/popup/popup.html")
      : "";
  const isSelf = (tab) => Boolean(popupOrigin && tab?.url && tab.url.startsWith(popupOrigin));

  const current = await browser.tabs.query({ active: true, currentWindow: true });
  if (current[0] && !isSelf(current[0])) return current[0];

  const focused = await browser.tabs.query({ active: true, lastFocusedWindow: true });
  if (focused[0] && !isSelf(focused[0])) return focused[0];

  const normal = await browser.tabs.query({ windowType: "normal" });
  const candidates = normal
    .filter((t) => !t.incognito && !isSelf(t))
    .sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
  return candidates[0] || current[0];
}

/**
 * @param {Tab} tab
 * @returns {boolean}
 */
export function isYoutubeTab(tab) {
  try {
    const url = new URL(getTabUrl(tab));
    return isYouTubeHost(url.hostname);
  } catch {
    return false;
  }
}

/** @param {Tab} tab @returns {boolean} */
export function isYoutubeVideoTab(tab) {
  return !tab.incognito && !!parseYouTubeVideoId(getTabUrl(tab));
}

// ---------------------------------------------------------------------------
// Tab collection
// ---------------------------------------------------------------------------

/**
 * @param {number} windowId
 * @param {(tab: Tab) => boolean} [filterFn]
 * @returns {Promise<Tab[]>}
 */
export async function getVideoTabsInWindow(windowId, filterFn) {
  const allTabs = await browser.tabs.query({ windowId });
  return allTabs.filter((tab) => isYoutubeVideoTab(tab) && (!filterFn || filterFn(tab)));
}

/**
 * @returns {Promise<Tab[]>}
 */
export async function getAllVideoTabsAcrossWindows() {
  const allTabs = await browser.tabs.query({ windowType: "normal" });
  return allTabs.filter(isYoutubeVideoTab);
}
