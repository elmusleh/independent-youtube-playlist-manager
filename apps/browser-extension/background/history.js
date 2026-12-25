import { mutateLibrary } from "./library-mutations.js";
/* eslint-disable no-console */
import { HISTORY_KEY } from "./utils.js";
import { METADATA_UPDATED_AT_KEY } from "./metadata-queue.js";

const PLACEHOLDER_TITLES = new Set(
  "|undefined|null|unknown title|private video|deleted video|unplayable video|[private video]|[deleted video]|[unavailable video]|unavailable video".split(
    "|"
  )
);
const PLACEHOLDER_CHANNELS = new Set(
  "|undefined|null|unknown channel|private channel|deleted channel|unplayable channel|[unavailable]|unavailable".split(
    "|"
  )
);
const healedWatchIds = new Set();

/** Passively heals missing/unavailable metadata when watching a video on YouTube. */
async function healMetadataFromWatch(videoId, title, channel, dur) {
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  const cleanChannel = typeof channel === "string" ? channel.trim() : "";
  const durationSeconds = Number.isFinite(dur) && dur > 0 ? Math.round(dur) : 0;
  if (!videoId || !cleanTitle || PLACEHOLDER_TITLES.has(cleanTitle.toLowerCase())) return;
  if (healedWatchIds.has(videoId)) return;
  const safeChannel =
    cleanChannel && !PLACEHOLDER_CHANNELS.has(cleanChannel.toLowerCase()) ? cleanChannel : "";

  const g = /** @type {any} */ (globalThis);
  const vs = g.videoService;
  const writeMeta =
    typeof vs?.cacheScrapedMetadata === "function"
      ? (/** @type {Record<string, any>} */ m) => vs.cacheScrapedMetadata(m)
      : typeof vs?.cacheMetadata === "function"
        ? (/** @type {Record<string, any>} */ m) => vs.cacheMetadata(m)
        : null;
  if (!writeMeta) return;

  try {
    if (typeof vs?.getVideoMetadataBatch === "function") {
      const c = (await vs.getVideoMetadataBatch([videoId]))?.[videoId];
      if (c && !c.isUnavailable && !c.isPrivate && !c.isDeleted && !c.isBroken) {
        healedWatchIds.add(videoId);
        return;
      }
    }
    await writeMeta({
      [videoId]: {
        videoId,
        title: cleanTitle,
        ...(safeChannel ? { channel: safeChannel } : {}),
        ...(durationSeconds > 0 ? { durationSeconds } : {}),
        isPrivate: false,
        isDeleted: false,
        isBroken: false,
        isUnavailable: false,
      },
    });
    healedWatchIds.add(videoId);
    await browser.storage.local.set({ [METADATA_UPDATED_AT_KEY]: Date.now() });
  } catch {
    /* best-effort passive healing; never block watch history */
  }
}

// ---------------------------------------------------------------------------
// Watch history persistence
// ---------------------------------------------------------------------------

/**
 * Save video watch history
 * @param {string} videoId
 * @param {number} t - Watch position in seconds
 * @param {number} dur - Video duration in seconds
 * @param {string} title
 * @param {string} channel
 * @param {boolean} isCompleted
 */
export async function saveHistory(videoId, t, dur, title, channel, isCompleted) {
  const start = Date.now();
  try {
    if (window.logSystemEvent)
      await window.logSystemEvent(
        "INFO",
        `Background: Saving history for ${videoId} at ${t}s (Completed: ${isCompleted})`
      );
    const data = await browser.storage.local.get(HISTORY_KEY);
    const history = data[HISTORY_KEY] || {};

    const existing = history[videoId] || {};
    const stickyCompleted = Boolean(existing.isCompleted);

    history[videoId] = {
      title: title || existing.title || "Unknown Title",
      channel: channel || existing.channel || "Unknown Channel",
      timestamp: stickyCompleted && !isCompleted ? Math.max(t, Number(existing.timestamp) || 0) : t,
      duration: dur || Number(existing.duration) || 0,
      isCompleted: Boolean(isCompleted || stickyCompleted),
      lastWatchedAt: Date.now(),
    };
    await browser.storage.local.set({ [HISTORY_KEY]: history });
    await healMetadataFromWatch(videoId, title, channel, dur);
    return true;
  } catch (e) {
    console.error("[Background] saveHistory failed:", e);
    return false;
  } finally {
    const duration = Date.now() - start;
    if (duration > 100 && window.logSystemEvent) {
      window.logSystemEvent("PERF", `saveHistory took ${duration}ms`);
    }
  }
}

/**
 * Get video watch history
 * @param {string} videoId
 * @returns {Promise<object|null>}
 */
export async function getHistory(videoId) {
  const start = Date.now();
  try {
    const data = await browser.storage.local.get(HISTORY_KEY);
    const history = data[HISTORY_KEY] || {};
    const item = history[videoId] || null;
    if (item) {
      return {
        ...item,
        t: item.timestamp,
        dur: item.duration,
        ts: item.lastWatchedAt,
      };
    }
    return null;
  } catch (e) {
    console.error("[Background] getHistory failed:", e);
    return null;
  } finally {
    const duration = Date.now() - start;
    if (duration > 100 && window.logSystemEvent) {
      window.logSystemEvent("PERF", `getHistory took ${duration}ms`);
    }
  }
}

// ---------------------------------------------------------------------------
// Delete a single history entry
// ---------------------------------------------------------------------------

/**
 * Delete a single video's watch history entry
 * @param {string} videoId
 * @returns {Promise<boolean>}
 */
export async function deleteHistoryItem(videoId) {
  const start = Date.now();
  try {
    if (window.logSystemEvent)
      await window.logSystemEvent("INFO", `Background: Deleting history for ${videoId}`);
    const data = await browser.storage.local.get(HISTORY_KEY);
    const history = data[HISTORY_KEY] || {};

    if (!(videoId in history)) {
      if (window.logSystemEvent)
        await window.logSystemEvent("WARN", `Background: History entry ${videoId} not found`);
      return false;
    }

    delete history[videoId];
    await browser.storage.local.set({ [HISTORY_KEY]: history });

    if (window.logSystemEvent)
      await window.logSystemEvent("INFO", `Background: Deleted history entry for ${videoId}`);
    return true;
  } catch (e) {
    console.error("[Background] deleteHistoryItem failed:", e);
    return false;
  } finally {
    const duration = Date.now() - start;
    if (duration > 100 && window.logSystemEvent) {
      window.logSystemEvent("PERF", `deleteHistoryItem took ${duration}ms`);
    }
  }
}

// ---------------------------------------------------------------------------
// Auto-cleanup of watched videos
// ---------------------------------------------------------------------------

/**
 * Handle auto-deletion of watched videos based on settings
 * @param {string} videoId
 * @param {string} playlistId
 */
export async function handleCleanupWatchedVideo(videoId, playlistId) {
  const start = Date.now();
  try {
    const settings = await window.getSettings();
    if (!settings.ruleAutoDelete) {
      if (window.logSystemEvent)
        await window.logSystemEvent(
          "INFO",
          `Background: Skipping cleanup for ${videoId} (ruleAutoDelete is false)`
        );
      return false;
    }

    if (window.logSystemEvent)
      await window.logSystemEvent(
        "INFO",
        `Background: Running cleanup for ${videoId} in playlist ${playlistId}`
      );

    const LOCAL_PLAYLISTS_KEY = "yph_local_playlists";
    const result = await browser.storage.local.get(LOCAL_PLAYLISTS_KEY);
    const playlists = result[LOCAL_PLAYLISTS_KEY] || [];

    const index = playlists.findIndex((p) => p.id === playlistId);
    if (index >= 0) {
      const playlist = playlists[index];

      // SAFEGUARD: Skip auto-delete for permanent playlists
      if (playlist.isPermanent) {
        if (window.logSystemEvent)
          await window.logSystemEvent("INFO", `[CLEANUP] Skipping permanent playlist`, {
            videoId,
            playlistId,
          });
        return false;
      }

      const initialLength = playlist.videos.length;
      playlist.videos = playlist.videos.filter((id) => id !== videoId);

      if (playlist.videos.length < initialLength) {
        await mutateLibrary({ type: "remove-watched", id: playlistId, videoId });
        if (window.logSystemEvent)
          await window.logSystemEvent("INFO", `[CLEANUP] Video removed from local playlist`, {
            videoId,
            playlistId,
          });

        if (window.invalidatePlaylistCache) {
          window.invalidatePlaylistCache();
        }

        try {
          browser.runtime.sendMessage({ cmd: "update-saved-playlists" }).catch(() => {});
        } catch {
          /* ignore */
        }

        return true;
      }
    } else {
      if (window.logSystemEvent)
        await window.logSystemEvent(
          "WARN",
          `Background: Playlist ${playlistId} not found during cleanup`
        );
    }
    return false;
  } finally {
    const duration = Date.now() - start;
    if (duration > 100 && window.logSystemEvent) {
      window.logSystemEvent("PERF", `handleCleanupWatchedVideo took ${duration}ms`);
    }
  }
}

// ---------------------------------------------------------------------------
// Periodic pruning
// ---------------------------------------------------------------------------

export async function pruneHistory() {
  try {
    const settings = await window.getSettings();
    const retentionDays = settings.ruleHistoryRetentionDays || 30;
    const cutoffTs = Date.now() - retentionDays * 24 * 60 * 60 * 1000;

    const data = await browser.storage.local.get(HISTORY_KEY);
    const history = data[HISTORY_KEY];
    if (!history) return;

    let deletedCount = 0;
    for (const videoId in history) {
      if (history[videoId].lastWatchedAt < cutoffTs) {
        delete history[videoId];
        deletedCount++;
      }
    }

    if (deletedCount > 0) {
      await browser.storage.local.set({ [HISTORY_KEY]: history });
      if (window.logSystemEvent)
        await window.logSystemEvent(
          "INFO",
          `Background: Pruned ${deletedCount} stale history records`
        );
    }
  } catch (e_inner) {
    console.error("Failed to prune history:", e_inner);
  }
}

/**
 * Prune IndexedDB metadata cache entries older than 30 days
 */
export function pruneStaleMetadataCache() {
  if (typeof indexedDB === "undefined") return;
  try {
    const dbRequest = indexedDB.open("yph_metadata_db_v2");
    dbRequest.onupgradeneeded = (e) => {
      // Never initialize an empty v1 database before db-service creates its store.
      if (e.oldVersion === 0) e.target.transaction?.abort();
    };
    dbRequest.onerror = (e) => {
      if (e.target.error?.name === "AbortError") return;
      console.warn("[Background] Failed to open metadata cache for pruning:", e.target.error);
    };
    dbRequest.onsuccess = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains("metadata")) {
        db.close();
        return;
      }
      const tx = db.transaction("metadata", "readwrite");
      tx.oncomplete = tx.onabort = () => db.close();
      tx.onerror = (ev) => {
        console.warn("[Background] Prune transaction failed:", ev.target.error);
        db.close();
      };
      const req = tx.objectStore("metadata").openCursor();
      const now = Date.now();
      const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
      req.onsuccess = (event) => {
        const cursor = event.target.result;
        if (!cursor) return;
        if (String(cursor.key).startsWith("yph:meta:")) {
          const val = cursor.value;
          if (val && val.lastCachedAt && now - val.lastCachedAt > MAX_AGE_MS) cursor.delete();
        }
        cursor.continue();
      };
    };
  } catch (err) {
    console.warn("[Background] Stale cache pruning failed:", err);
  }
}
