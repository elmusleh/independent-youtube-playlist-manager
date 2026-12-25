import { libraryFixture } from "../test-support/library-fixture";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const clearArchivedThumbnails = vi.fn(async () => {});
const restoreThumbnails = vi.fn(async () => {});
const dbGetAllMetadata = vi.fn(async () => ({}));
const dbPutMetadataBatch = vi.fn(async () => {});
const dbClearMetadata = vi.fn(async () => {});
let testBrowser: any;

vi.mock("./thumbnail-archive", () => ({
  archivedThumbnails: vi.fn(async () => ({})),
  clearArchivedThumbnails,
  restoreThumbnails,
  validThumbnail: () => true,
}));

vi.mock("./db-service.js", () => ({
  dbGetAllMetadata,
  dbPutMetadataBatch,
  dbClearMetadata,
}));

function fullBackup(data: Record<string, unknown>) {
  return { format: "yph_full_backup", schemaVersion: 2, data: { playlists: [], ...data } };
}

describe("importFullDatabaseBackup thumbnail archive", () => {
  beforeEach(async () => {
    clearArchivedThumbnails.mockClear();
    restoreThumbnails.mockClear();
    dbGetAllMetadata.mockReset().mockResolvedValue({});
    dbPutMetadataBatch.mockReset();
    dbClearMetadata.mockReset();
    vi.resetModules();
    testBrowser = (await libraryFixture()).api;
    testBrowser.storage.sync = { set: vi.fn(), remove: vi.fn() };
    testBrowser.storage.local.set.mockClear();
  });

  it("clears the archive when an older backup without thumbnails overwrites the database", async () => {
    const { importFullDatabaseBackup } = await import("./backup-service");

    const result = await importFullDatabaseBackup(fullBackup({}), "overwrite");

    expect(result.success).toBe(true);
    expect(clearArchivedThumbnails).toHaveBeenCalledTimes(1);
    expect(restoreThumbnails).not.toHaveBeenCalled();
  });

  it("restores thumbnails after clearing when the backup carries them", async () => {
    const { importFullDatabaseBackup } = await import("./backup-service");
    const thumbnails = { dQw4w9WgXcQ: "data:image/png;base64,YWJj" };

    const result = await importFullDatabaseBackup(fullBackup({ thumbnails }), "overwrite");

    expect(result.success).toBe(true);
    expect(clearArchivedThumbnails).toHaveBeenCalledTimes(1);
    expect(restoreThumbnails).toHaveBeenCalledWith(thumbnails);
  });

  it("leaves the archive alone when merging", async () => {
    const { importFullDatabaseBackup } = await import("./backup-service");

    await importFullDatabaseBackup(fullBackup({}), "merge");

    expect(clearArchivedThumbnails).not.toHaveBeenCalled();
    expect(restoreThumbnails).not.toHaveBeenCalled();
  });

  it("rejects unsupported backup versions before touching any local store", async () => {
    const { importFullDatabaseBackup } = await import("./backup-service");

    const result = await importFullDatabaseBackup(
      { format: "yph_full_backup", schemaVersion: 99, data: { playlists: [] } },
      "overwrite"
    );

    expect(result.success).toBe(false);
    expect(dbClearMetadata).not.toHaveBeenCalled();
    expect(dbPutMetadataBatch).not.toHaveBeenCalled();
    expect(clearArchivedThumbnails).not.toHaveBeenCalled();
    expect(restoreThumbnails).not.toHaveBeenCalled();
    expect(testBrowser.storage.local.set).not.toHaveBeenCalled();
    expect(testBrowser.storage.sync.set).not.toHaveBeenCalled();
  });

  it("restores canonical and legacy watch history entries into local_yt_history schema", async () => {
    const { importFullDatabaseBackup } = await import("./backup-service");
    const result = await importFullDatabaseBackup(
      fullBackup({
        history: {
          dQw4w9WgXcQ: {
            title: "Canonical Entry",
            channel: "Chan A",
            timestamp: 120,
            duration: 300,
            isCompleted: false,
            lastWatchedAt: 1700001000000,
          },
          abc12345678: {
            title: "Legacy Entry",
            channel: "Chan B",
            t: 290,
            dur: 300,
            lastUpdated: 1700002000000,
          },
        },
      }),
      "overwrite"
    );

    expect(result.success).toBe(true);
    expect(result.importedHistory).toBe(2);
    const historyCall = testBrowser.storage.local.set.mock.calls.find(
      (args: any[]) => args[0]?.local_yt_history
    );
    expect(historyCall?.[0]?.local_yt_history).toEqual({
      dQw4w9WgXcQ: {
        title: "Canonical Entry",
        channel: "Chan A",
        timestamp: 120,
        duration: 300,
        isCompleted: false,
        lastWatchedAt: 1700001000000,
      },
      abc12345678: {
        title: "Legacy Entry",
        channel: "Chan B",
        timestamp: 290,
        duration: 300,
        isCompleted: true,
        lastWatchedAt: 1700002000000,
      },
    });
  });

  it("merges watch history using canonical timestamp and lastWatchedAt comparisons", async () => {
    const { importFullDatabaseBackup } = await import("./backup-service");
    await testBrowser.storage.local.set({
      local_yt_history: {
        dQw4w9WgXcQ: {
          title: "Local Newer",
          channel: "Chan",
          timestamp: 200,
          duration: 300,
          isCompleted: false,
          lastWatchedAt: 1700005000000,
        },
        xyz98765432: {
          title: "Local Older",
          channel: "Chan",
          timestamp: 30,
          duration: 300,
          isCompleted: false,
          lastWatchedAt: 1700001000000,
        },
      },
    });
    testBrowser.storage.local.set.mockClear();

    const result = await importFullDatabaseBackup(
      fullBackup({
        history: {
          dQw4w9WgXcQ: {
            title: "Backup Older",
            channel: "Chan",
            timestamp: 50,
            duration: 300,
            isCompleted: false,
            lastWatchedAt: 1700002000000,
          },
          xyz98765432: {
            title: "Backup Further Along",
            channel: "Chan",
            timestamp: 180,
            duration: 300,
            isCompleted: false,
            lastWatchedAt: 1700006000000,
          },
        },
      }),
      "merge"
    );

    expect(result.success).toBe(true);
    expect(result.importedHistory).toBe(1);
    const historyCall = testBrowser.storage.local.set.mock.calls.find(
      (args: any[]) => args[0]?.local_yt_history
    );
    expect(historyCall?.[0]?.local_yt_history?.dQw4w9WgXcQ?.timestamp).toBe(200);
    expect(historyCall?.[0]?.local_yt_history?.xyz98765432?.timestamp).toBe(180);
  });
});

afterEach(() => vi.unstubAllGlobals());
