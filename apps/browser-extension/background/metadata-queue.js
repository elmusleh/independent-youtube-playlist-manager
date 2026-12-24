// @ts-check
/**
 * Durable background metadata enrichment queue.
 *
 * Whenever videos or playlists are added, captured, imported, or synced, their
 * video IDs are queued in `browser.storage.local` (`yph_metadata_bg_queue`) and
 * enriched politely in the background using the existing multi-tier engine
 * (`ytFetchVideoDurations`) + shared IndexedDB cache (`videoService.cacheMetadata`).
 *
 * Surviving MV3 service-worker suspension:
 * - Queue state is persisted before & after every batch of 25 videos.
 * - A `browser.alarms` watchdog (`yph-metadata-queue`) automatically wakes the
 *   worker to resume remaining batches if suspended mid-job.
 */

export const METADATA_QUEUE_KEY = "yph_metadata_bg_queue";
export const METADATA_UPDATED_AT_KEY = "yph_metadata_bg_updated_at";
export const METADATA_ALARM_NAME = "yph-metadata-queue";

const BATCH_SIZE = 25;
const MAX_QUEUE_SIZE = 10000;
const INTER_BATCH_DELAY_MS = 750;
const VALID_ID = /^[\w-]{11}$/;

let isDraining = false;
/** @type {ReturnType<typeof setTimeout> | null} */
let continueTimer = null;

/** @typedef {{ ids: string[], updatedAt: number, backoffUntil?: number, failures?: number }} QueueState */

/** @returns {Promise<QueueState>} */
async function readQueue() {
  try {
    const stored = await browser.storage.local.get(METADATA_QUEUE_KEY);
    const raw = stored?.[METADATA_QUEUE_KEY];
    if (raw && Array.isArray(raw.ids)) {
      return {
        ids: raw.ids.filter((id) => typeof id === "string" && VALID_ID.test(id)),
        updatedAt: Number(raw.updatedAt) || 0,
        backoffUntil: Number(raw.backoffUntil) || 0,
        failures: Number(raw.failures) || 0,
      };
    }
  } catch {
    /* best effort */
  }
  return { ids: [], updatedAt: 0, backoffUntil: 0, failures: 0 };
}

/** @param {QueueState} state */
async function writeQueue(state) {
  await browser.storage.local.set({ [METADATA_QUEUE_KEY]: state });
}

function scheduleAlarm(delayMinutes = 1) {
  try {
    if (typeof browser !== "undefined" && browser.alarms?.create) {
      browser.alarms.create(METADATA_ALARM_NAME, { delayInMinutes: Math.max(1, delayMinutes) });
    }
  } catch {
    /* ignore in environments without alarms */
  }
}

function clearAlarm() {
  try {
    if (typeof browser !== "undefined" && browser.alarms?.clear) {
      browser.alarms.clear(METADATA_ALARM_NAME);
    }
  } catch {
    /* ignore */
  }
}

/**
 * Add video IDs to the persistent background metadata queue and kick off
 * enrichment cleanly.
 * @param {string[]} videoIds
 * @returns {Promise<number>} New queue length
 */
export async function enqueueMetadataIds(videoIds) {
  if (!Array.isArray(videoIds) || videoIds.length === 0) return 0;
  const valid = videoIds.filter((id) => typeof id === "string" && VALID_ID.test(id));
  if (valid.length === 0) return 0;

  const state = await readQueue();
  const seen = new Set(state.ids);
  let added = 0;
  for (const id of valid) {
    if (seen.has(id)) continue;
    if (state.ids.length >= MAX_QUEUE_SIZE) break;
    seen.add(id);
    state.ids.push(id);
    added += 1;
  }

  if (added > 0) {
    state.updatedAt = Date.now();
    await writeQueue(state);
    scheduleAlarm(1);
    void drainMetadataQueue();
  }
  return state.ids.length;
}

/**
 * Process a single polite batch (up to 25 videos) from the durable queue.
 * Skips videos already cached in IndexedDB.
 * @returns {Promise<{ processed: number, fetched: number, remaining: number, paused?: boolean }>}
 */
export async function processMetadataQueueBatch() {
  const state = await readQueue();
  if (state.ids.length === 0) {
    clearAlarm();
    return { processed: 0, fetched: 0, remaining: 0 };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    scheduleAlarm(2);
    return { processed: 0, fetched: 0, remaining: state.ids.length, paused: true };
  }

  if (state.backoffUntil && Date.now() < state.backoffUntil) {
    const mins = Math.max(1, Math.ceil((state.backoffUntil - Date.now()) / 60000));
    scheduleAlarm(mins);
    return { processed: 0, fetched: 0, remaining: state.ids.length, paused: true };
  }

  const g = /** @type {any} */ (globalThis);
  if (typeof g.getSettings === "function") {
    const settings = await g.getSettings().catch(() => ({}));
    if (settings && settings.autoFetchMetadata === false) {
      clearAlarm();
      return { processed: 0, fetched: 0, remaining: state.ids.length, paused: true };
    }
  }

  if (typeof g.ytFetchVideoDurations !== "function") {
    return { processed: 0, fetched: 0, remaining: state.ids.length, paused: true };
  }

  const batch = state.ids.slice(0, BATCH_SIZE);

  // Skip IDs already present in IndexedDB (including resolved & terminal tombstones)
  let missing = batch;
  if (typeof g.videoService?.getVideoMetadataBatch === "function") {
    try {
      const cached = await g.videoService.getVideoMetadataBatch(batch);
      missing = batch.filter((id) => !cached?.[id]);
    } catch {
      /* best effort; fall back to fetching batch */
    }
  }

  let fetchedCount = 0;
  if (missing.length > 0) {
    try {
      const results = await g.ytFetchVideoDurations(missing);
      if (results && results.size > 0) {
        /** @type {Record<string, any>} */
        const batchObj = {};
        results.forEach((val, key) => {
          batchObj[key] = val;
        });
        fetchedCount = Object.keys(batchObj).length;
        if (typeof g.videoService?.cacheMetadata === "function") {
          await g.videoService.cacheMetadata(batchObj);
        }
        await browser.storage.local.set({ [METADATA_UPDATED_AT_KEY]: Date.now() });
      }
    } catch {
      const failures = Math.min(6, (state.failures || 0) + 1);
      const backoffMs = Math.min(5 * 60 * 1000, 15000 * Math.pow(2, failures - 1));
      await writeQueue({
        ids: state.ids,
        updatedAt: Date.now(),
        backoffUntil: Date.now() + backoffMs,
        failures,
      });
      scheduleAlarm(Math.max(1, Math.ceil(backoffMs / 60000)));
      return { processed: 0, fetched: 0, remaining: state.ids.length, paused: true };
    }
  }

  // Re-read in case new IDs arrived while fetching so we never drop concurrent additions.
  const latest = await readQueue();
  const doneSet = new Set(batch);
  const remainingIds = latest.ids.filter((id) => !doneSet.has(id));
  await writeQueue({
    ids: remainingIds,
    updatedAt: Date.now(),
    backoffUntil: 0,
    failures: 0,
  });

  if (remainingIds.length > 0) {
    scheduleAlarm(1);
  } else {
    clearAlarm();
  }

  return {
    processed: batch.length,
    fetched: fetchedCount,
    remaining: remainingIds.length,
  };
}

/** Drain queued batches sequentially with polite pacing between batches. */
export async function drainMetadataQueue() {
  if (isDraining) return;
  isDraining = true;
  if (continueTimer) {
    clearTimeout(continueTimer);
    continueTimer = null;
  }
  try {
    const res = await processMetadataQueueBatch();
    if (!res.paused && res.remaining > 0) {
      continueTimer = setTimeout(() => {
        continueTimer = null;
        void drainMetadataQueue();
      }, INTER_BATCH_DELAY_MS);
    }
  } finally {
    isDraining = false;
  }
}

/** Extract all video IDs from local playlists array changes.
 * @param {any[]} playlists */
function collectIdsFromPlaylists(playlists) {
  if (!Array.isArray(playlists)) return [];
  const out = [];
  for (const pl of playlists) {
    if (Array.isArray(pl?.videos)) {
      for (const id of pl.videos) {
        if (typeof id === "string" && VALID_ID.test(id)) out.push(id);
      }
    }
  }
  return out;
}

/** Wire background side-effect listeners (safe to import in worker or tests). */
export function registerBackgroundMetadataListeners() {
  const g = /** @type {any} */ (globalThis);
  g.yphEnqueueMetadata = (/** @type {string[]} */ ids) => {
    void enqueueMetadataIds(ids);
  };

  if (typeof browser === "undefined") return;

  browser.alarms?.onAlarm?.addListener((alarm) => {
    if (alarm?.name === METADATA_ALARM_NAME) void drainMetadataQueue();
  });

  browser.runtime?.onStartup?.addListener(() => {
    void drainMetadataQueue();
  });

  browser.storage?.onChanged?.addListener((changes, area) => {
    if (
      (area === "sync" || area === "local") &&
      "autoFetchMetadata" in changes &&
      changes.autoFetchMetadata?.newValue !== false
    ) {
      void drainMetadataQueue();
    }
    if (area !== "local") return;
    if ("yph_local_playlists" in changes) {
      const prevSet = new Set(collectIdsFromPlaylists(changes.yph_local_playlists?.oldValue));
      const nextIds = collectIdsFromPlaylists(changes.yph_local_playlists?.newValue);
      const added = nextIds.filter((id) => !prevSet.has(id));
      if (added.length > 0) void enqueueMetadataIds(added);
    }
    if ("yphPlaylistBuilder" in changes) {
      const prevSet = new Set(changes.yphPlaylistBuilder?.oldValue || []);
      const nextIds = Array.isArray(changes.yphPlaylistBuilder?.newValue)
        ? changes.yphPlaylistBuilder.newValue
        : [];
      const added = nextIds.filter((id) => !prevSet.has(id));
      if (added.length > 0) void enqueueMetadataIds(added);
    }
  });
}

// Auto-register when loaded inside the extension background runtime
if (
  typeof globalThis !== "undefined" &&
  typeof browser !== "undefined" &&
  typeof process === "undefined"
) {
  registerBackgroundMetadataListeners();
  void drainMetadataQueue();
}
