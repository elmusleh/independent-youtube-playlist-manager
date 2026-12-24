/// <reference path="./popup.d.ts" />
/// <reference path="../playlist-manager/src/types/services.d.ts" />

import { getById, getErrorMessage, log, YOUTUBE_REGEX, waitForGlobal } from "./utils.js";
import { getActiveTab, isYoutubeTab } from "./tabs.js";
import { getTabUrl, sameTabPage } from "../shared/tab-selection.js";
import {
  cleanYouTubePlaylistTitle,
  extractYouTubePlaylistId,
  fetchYouTubePlaylistPage,
  normalizeScrapedPlaylistItems,
} from "../shared/playlist-page.js";
import { durationLabelToISO, durationLabelToSeconds } from "../shared/duration-label.js";
import {
  showChannelModal,
  hideChannelModal,
  isYoutubeChannelPage,
  handleChannelImport,
} from "./channel.js";
import { executeQuickAddByScope } from "./quick-add.js";
import { updateTargetUI, initTargetData, loadDefaultTabScope } from "./target.js";
import { state } from "./state.js";
import { preparePageImport, showPageImportError, pageAccessError } from "./page-import.js";

// ---------------------------------------------------------------------------
// Editor service modules are loaded by deferred <script type="module"> tags in
// popup.html (they set the window.* globals this page uses: getSettings,
// getPlaylists, videoService, logSystemEvent). The handlers below never wait on
// them; init() only hydrates state once those globals are present.
// ---------------------------------------------------------------------------

// Resolves once init() finishes hydrating settings/scope/target data. Quick Add
// awaits it so it never executes with the pre-hydration defaults.
let markReady;
const readyPromise = new Promise((resolve) => {
  markReady = resolve;
});

/** Minimal local fallback so quick-add never depends on a loaded module. */
function fallbackVideoService() {
  return {
    parseYoutubeId: (url) => {
      const match = YOUTUBE_REGEX.exec(url);
      return match ? match[1] : null;
    },
    parseYoutubeIds: (text) => {
      const videoIds = [];
      const regex = new RegExp(YOUTUBE_REGEX.source, "ig");
      let match;
      while ((match = regex.exec(text))) videoIds.push(match[1]);
      return videoIds;
    },
  };
}

// ---------------------------------------------------------------------------
// Click handlers — wired synchronously at module evaluation, before any await,
// so the popup is interactive on first paint.
// ---------------------------------------------------------------------------

function bind(id, handler) {
  const el = getById(id);
  if (!el) return;
  el.onclick = handler;
  const tag = el.tagName.toLowerCase();
  if (tag !== "button" && tag !== "a") {
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handler(e);
      }
    });
  }
}

async function openPlaylists() {
  try {
    await log("INFO", "Popup: My Playlists clicked");
    browser.tabs.create({ url: browser.runtime.getURL("/editor/index.html#/saved") });
    window.close();
  } catch (e) {
    const msg = getErrorMessage(e);
    await log("ERROR", "Popup: Failed to open playlists", msg);
    alert("Failed to open playlists: " + msg);
  }
}

async function openSettings() {
  try {
    await log("INFO", "Popup: Settings clicked");
    browser.tabs.create({ url: browser.runtime.getURL("/editor/index.html#/settings") });
    window.close();
  } catch (e) {
    const msg = getErrorMessage(e);
    await log("ERROR", "Popup: Failed to open settings", msg);
    alert("Failed to open settings: " + msg);
  }
}

async function openChannelImport() {
  try {
    await log("INFO", "Popup: Import from Channel clicked");
    const activeTab = await preparePageImport();
    const channelInfoDiv = getById("channel-info");
    if (channelInfoDiv) {
      channelInfoDiv.textContent = `${isYoutubeChannelPage(activeTab.url) ? "Channel" : "Page"}: ${
        activeTab.title || new URL(activeTab.url).hostname
      }`;
    }
    showChannelModal();
  } catch (e) {
    const msg = getErrorMessage(e);
    await log("ERROR", "Popup: Failed to open channel modal", msg);
    showPageImportError(pageAccessError(e));
  }
}

async function cachePopupScrapedItems(items) {
  const records = {};
  for (const item of items) {
    const durationISO = durationLabelToISO(item.durationLabel || "");
    if (!item.title && !item.channel && !durationISO) continue;
    records[item.id] = {
      videoId: item.id,
      title: item.title,
      channel: item.channel,
      durationISO,
      durationSeconds: durationLabelToSeconds(item.durationLabel || ""),
      isLive: durationISO ? durationISO === "LIVE" : undefined,
      lastCachedAt: Date.now(),
    };
  }
  if (
    Object.keys(records).length &&
    typeof state.videoService?.cacheScrapedMetadata === "function"
  ) {
    await state.videoService.cacheScrapedMetadata(records).catch(() => {});
  }
}

async function updateSavePlaylistHint() {
  const item = getById("save-playlist");
  const desc = item?.querySelector(".menu-item-desc");
  if (!item || !desc) return;
  try {
    const tab = await getActiveTab();
    const hasPlaylist = Boolean(extractYouTubePlaylistId(getTabUrl(tab)));
    item.classList.toggle("menu-item-muted", !hasPlaylist);
    desc.textContent = hasPlaylist
      ? "Clones the active YT playlist"
      : "Open a YouTube playlist page first";
  } catch {
    /* keep default label */
  }
}

async function savePlaylist() {
  const item = getById("save-playlist");
  const desc = item?.querySelector(".menu-item-desc");
  const prevDesc = desc?.textContent || "";
  try {
    showPageImportError();
    await log("INFO", "Popup: Save current YouTube playlist clicked");
    const activeTab = await getActiveTab();
    if (!activeTab) throw new Error("No active tab found");
    const tabUrl = getTabUrl(activeTab);
    if (!isYoutubeTab(activeTab)) {
      await log("WARN", "Popup: Active tab is not YouTube");
      return showPageImportError(
        "Open a YouTube playlist page (youtube.com/playlist?list=...) or a video in a playlist to save it."
      );
    }

    const tabId = activeTab.id;
    const playlistId = extractYouTubePlaylistId(tabUrl);
    if (desc) desc.textContent = "Reading playlist videos...";
    await log("INFO", `Popup: Fetching video IDs from tab ${tabId}`);
    let items = [];
    try {
      const result = await browser.scripting.executeScript({
        target: { tabId },
        files: ["/content-scripts/injectors/get-playlist-video-ids.js"],
      });
      items = normalizeScrapedPlaylistItems(result?.[0]?.result);
    } catch (scriptErr) {
      await log(
        "WARN",
        "Popup: Playlist DOM scrape failed, trying fallback",
        getErrorMessage(scriptErr)
      );
    }

    let resolvedTitle = "";
    if (items.length === 0 && playlistId) {
      const fetched = await fetchYouTubePlaylistPage(playlistId);
      items = normalizeScrapedPlaylistItems(fetched.videos);
      resolvedTitle = fetched.title || "";
    }

    if (items.length === 0) {
      await log("WARN", "Popup: No video IDs found on current tab");
      return showPageImportError(
        playlistId
          ? "No videos were found in this playlist. Scroll the playlist or make sure it is not empty and retry."
          : "Open a YouTube playlist page (youtube.com/playlist?list=...) or a video in a playlist to save it."
      );
    }

    const current = await browser.tabs.get(tabId);
    if (
      !sameTabPage(getTabUrl(current), tabUrl) ||
      current.windowId !== activeTab.windowId ||
      current.incognito
    ) {
      throw new Error("The playlist page changed or is private. Retry on the source page.");
    }

    await cachePopupScrapedItems(items);

    const response = await browser.runtime.sendMessage({
      cmd: "capture",
      action: "start",
      args: {
        ids: items.map((v) => v.id),
        mode: "new",
        review: true,
        title: cleanYouTubePlaylistTitle(resolvedTitle || activeTab.title),
        sourceTabId: tabId,
        sourceTabUrl: tabUrl,
      },
    });
    if (!response?.ok) throw new Error(response?.error || "Could not open playlist review.");
    window.close();
  } catch (e) {
    await log("ERROR", "Popup: Failed to save playlist", getErrorMessage(e));
    showPageImportError("Failed to save playlist: " + getErrorMessage(e));
  } finally {
    if (desc && prevDesc) desc.textContent = prevDesc;
  }
}

function wireUI() {
  bind("open-playlists", openPlaylists);
  bind("open-settings", openSettings);
  bind("popup-settings-link", openSettings);
  bind("import-channel", openChannelImport);
  bind("back-to-menu", hideChannelModal);
  bind("save-playlist", savePlaylist);

  const confirm = getById("confirm-import");
  if (confirm) confirm.onclick = () => handleChannelImport(state.videoService);

  const fav = getById("btn-target-fav");
  if (fav) {
    fav.onclick = () => {
      state.targetUserSelected = true;
      state.activeTargetMode = "favorite";
      updateTargetUI();
    };
  }

  const latest = getById("btn-target-latest");
  if (latest) {
    latest.onclick = () => {
      state.targetUserSelected = true;
      state.activeTargetMode = "latest";
      updateTargetUI();
    };
  }

  const targetSelect = getById("select-target-playlist");
  if (targetSelect) {
    targetSelect.onchange = (e) => {
      const target = e.target;
      if (!target) return;
      state.targetUserSelected = true;
      if (target.value === "__create_new__") {
        state.activeTargetMode = "create";
      } else {
        state.activeTargetMode = "custom";
        state.selectedPlaylistId = target.value;
      }
      updateTargetUI();
    };
  }

  const scopeSelect = getById("select-tab-scope");
  if (scopeSelect) {
    scopeSelect.onchange = () => {
      state.scopeUserSelected = true;
    };
  }

  const execute = getById("btn-execute-add");
  if (execute) {
    execute.onclick = async () => {
      await readyPromise;
      const scope = getById("select-tab-scope").value;
      await executeQuickAddByScope(scope);
    };
  }
}

// ---------------------------------------------------------------------------
// init — data hydration only. Handlers are already live.
// ---------------------------------------------------------------------------

async function init() {
  await log("INFO", "Popup: Initializing...");

  const videoService = await waitForGlobal("videoService", 20);
  state.videoService = videoService || fallbackVideoService();
  state.parseYoutubeId = state.videoService.parseYoutubeId;

  // Theme / default-target correction (mode.js already painted the best guess).
  try {
    const getSettings = await waitForGlobal("getSettings", 20);
    const settings = getSettings ? await getSettings() : null;
    if (settings) {
      let theme = settings.themeChoice;
      if (theme === "device") {
        theme = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      if (theme === "dark" || theme === "light") {
        document.documentElement.dataset.theme = theme;
        document.documentElement.style.colorScheme = theme;
      }
      if (settings.defaultQuickAddTarget && !state.targetUserSelected) {
        state.activeTargetMode = settings.defaultQuickAddTarget;
      }
    }
  } catch (e) {
    await log("WARN", "Popup: Could not load settings", getErrorMessage(e));
  }

  updateTargetUI();
  await updateSavePlaylistHint();
  await loadDefaultTabScope();
  await initTargetData();

  await log("INFO", "Popup: Initialization complete");
}

wireUI();
init()
  .catch((e) => log("ERROR", "Popup: init failed", getErrorMessage(e)))
  .finally(markReady);
