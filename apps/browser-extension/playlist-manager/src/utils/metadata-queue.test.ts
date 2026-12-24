import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  enqueueMetadataIds,
  METADATA_ALARM_NAME,
  METADATA_QUEUE_KEY,
  METADATA_UPDATED_AT_KEY,
  processMetadataQueueBatch,
} from "../../../background/metadata-queue.js";

describe("background metadata enrichment queue", () => {
  let stored: Record<string, any>;
  let alarmsCreate: ReturnType<typeof vi.fn>;
  let alarmsClear: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    stored = {};
    alarmsCreate = vi.fn();
    alarmsClear = vi.fn();
    vi.stubGlobal("browser", {
      storage: {
        local: {
          get: vi.fn(async (key: string) => ({ [key]: stored[key] })),
          set: vi.fn(async (obj: Record<string, any>) => {
            Object.assign(stored, obj);
          }),
        },
      },
      alarms: {
        create: alarmsCreate,
        clear: alarmsClear,
      },
    });
    (globalThis as any).getSettings = vi.fn().mockResolvedValue({ autoFetchMetadata: true });
    (globalThis as any).videoService = {
      getVideoMetadataBatch: vi.fn().mockResolvedValue({}),
      cacheMetadata: vi.fn().mockResolvedValue(undefined),
    };
    (globalThis as any).ytFetchVideoDurations = vi.fn(async (ids: string[]) => {
      const m = new Map<string, any>();
      for (const id of ids) m.set(id, { videoId: id, title: `Title ${id}`, durationSeconds: 90 });
      return m;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete (globalThis as any).getSettings;
    delete (globalThis as any).videoService;
    delete (globalThis as any).ytFetchVideoDurations;
  });

  it("deduplicates valid IDs, skips already-cached videos, fetches missing ones, and signals UI", async () => {
    const idA = "aaaaaaaaaaa";
    const idB = "bbbbbbbbbbb";
    stored[METADATA_QUEUE_KEY] = { ids: [idA, idB], updatedAt: Date.now() };
    (globalThis as any).videoService.getVideoMetadataBatch.mockResolvedValue({
      [idA]: { videoId: idA, title: "Already Cached" },
    });

    const res = await processMetadataQueueBatch();

    expect(res).toEqual({ processed: 2, fetched: 1, remaining: 0 });
    expect((globalThis as any).ytFetchVideoDurations).toHaveBeenCalledWith([idB]);
    expect((globalThis as any).videoService.cacheMetadata).toHaveBeenCalledWith({
      [idB]: expect.objectContaining({ title: `Title ${idB}` }),
    });
    expect(stored[METADATA_UPDATED_AT_KEY]).toBeGreaterThan(0);
    expect(stored[METADATA_QUEUE_KEY].ids).toEqual([]);
    expect(alarmsClear).toHaveBeenCalledWith(METADATA_ALARM_NAME);
  });

  it("chunks large imports into batches of 25 and schedules a watchdog alarm for the remainder", async () => {
    const ids = Array.from({ length: 30 }, (_, i) => `vid${String(i).padStart(8, "0")}`);
    stored[METADATA_QUEUE_KEY] = { ids, updatedAt: Date.now() };

    const res = await processMetadataQueueBatch();

    expect(res.processed).toBe(25);
    expect(res.fetched).toBe(25);
    expect(res.remaining).toBe(5);
    expect(stored[METADATA_QUEUE_KEY].ids).toHaveLength(5);
    expect(alarmsCreate).toHaveBeenCalledWith(METADATA_ALARM_NAME, { delayInMinutes: 1 });
  });

  it("pauses cleanly when autoFetchMetadata is disabled in settings", async () => {
    (globalThis as any).getSettings.mockResolvedValue({ autoFetchMetadata: false });
    stored[METADATA_QUEUE_KEY] = { ids: ["ccccccccccc"], updatedAt: Date.now() };

    const res = await processMetadataQueueBatch();

    expect(res.paused).toBe(true);
    expect(res.remaining).toBe(1);
    expect((globalThis as any).ytFetchVideoDurations).not.toHaveBeenCalled();
  });

  it("backs off exponentially on fetch errors without dropping queued video IDs", async () => {
    stored[METADATA_QUEUE_KEY] = { ids: ["ddddddddddd"], updatedAt: Date.now() };
    (globalThis as any).ytFetchVideoDurations.mockRejectedValue(new Error("HTTP 429"));

    const res = await processMetadataQueueBatch();

    expect(res.paused).toBe(true);
    expect(stored[METADATA_QUEUE_KEY].ids).toEqual(["ddddddddddd"]);
    expect(stored[METADATA_QUEUE_KEY].failures).toBe(1);
    expect(stored[METADATA_QUEUE_KEY].backoffUntil).toBeGreaterThan(Date.now());
    expect(alarmsCreate).toHaveBeenCalledWith(METADATA_ALARM_NAME, { delayInMinutes: 1 });
  });

  it("filters invalid IDs and deduplicates on enqueue", async () => {
    // Pause draining during enqueue assertion so we inspect the persisted queue cleanly
    (globalThis as any).getSettings.mockResolvedValue({ autoFetchMetadata: false });
    const count = await enqueueMetadataIds([
      "eeeeeeeeeee",
      "invalid",
      "eeeeeeeeeee",
      "fffffffffff",
    ]);
    expect(count).toBe(2);
    expect(stored[METADATA_QUEUE_KEY].ids).toEqual(["eeeeeeeeeee", "fffffffffff"]);
  });
});
