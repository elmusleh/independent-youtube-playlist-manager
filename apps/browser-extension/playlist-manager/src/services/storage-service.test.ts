import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { libraryFixture } from "../test-support/library-fixture";
import type { Playlist } from "../types/model";

vi.mock("./logger-service.js", () => ({
  SystemLogger: { info: vi.fn(), error: vi.fn() },
}));

let stored: Record<string, any>;
beforeEach(async () => {
  vi.resetModules();
  const fixture = await libraryFixture({ yph_meta_cache_migrated_v2: true });
  stored = fixture.stored;
  window.isSignedIn = vi.fn().mockResolvedValue(false);
  await import("./storage-service");
});

it.each([1404, 14000])("saves %i sorted videos with nested reactive sort rules", async (count) => {
  const rules = new Proxy([new Proxy({ field: "channel", direction: "asc" }, {})], {});
  const playlist = {
    id: "local-large",
    title: "Large playlist",
    videos: Array.from({ length: count }, (_, i) => `video${String(i).padStart(6, "0")}`),
    timestamp: 1,
    isLocal: true,
    sortRules: rules,
  } as Playlist;
  await expect(window.savePlaylist(playlist, { syncToYoutube: false })).resolves.toBe(
    "local-large"
  );
  expect(stored.yph_local_playlists[0].videos).toEqual(playlist.videos);
  expect(stored.yph_local_playlists[0].sortRules).toEqual([{ field: "channel", direction: "asc" }]);
  playlist.videos.reverse();
  expect(stored.yph_local_playlists[0].videos[0]).toBe("video000000");
});

it("removes both legacy copies after migrating close-added-tabs", async () => {
  stored.closeContextAddedTabs = true;
  const api = (globalThis as any).browser;
  api.storage.sync = {
    get: vi.fn(async () => structuredClone(stored)),
    set: vi.fn(async (items: Record<string, any>) => Object.assign(stored, items)),
    remove: vi.fn(async (key: string) => delete stored[key]),
  };

  const { invalidateSettingsCache } = await import("./storage-service");
  const settings = await window.getSettings();

  expect(settings.closeAddedTabs).toBe(true);
  expect(stored).not.toHaveProperty("closeContextAddedTabs");
  expect(api.storage.sync.remove).toHaveBeenCalledWith("closeContextAddedTabs");
  expect(api.storage.local.remove).toHaveBeenCalledWith("closeContextAddedTabs");

  invalidateSettingsCache();
  expect((await window.getSettings()).closeAddedTabs).toBe(true);
});

it("preserves the saved playlist when storage fails and allows retry", async () => {
  const playlist = { id: "local-retry", title: "Retry", videos: ["video000000"], timestamp: 1 };
  await window.savePlaylist(playlist, { syncToYoutube: false });
  const previous = structuredClone(stored.yph_local_playlists);
  vi.mocked(browser.storage.local.set).mockRejectedValueOnce(new Error("Storage unavailable"));
  await expect(window.savePlaylist({ ...playlist, title: "Changed" })).rejects.toThrow(
    "Storage unavailable"
  );
  expect(stored.yph_local_playlists).toEqual(previous);
  await window.savePlaylist({ ...playlist, title: "Changed" });
  expect(stored.yph_local_playlists[0].title).toBe("Changed");
});

it("deduplicates repeated Manage playlist imports and preserves local-* IDs", async () => {
  const first = await window.importPlaylists([
    {
      id: "local-keep-id",
      title: "Saved Mix",
      videos: ["dQw4w9WgXcQ", "9bZkp7q19f0"],
      timestamp: 100,
    },
  ]);
  expect(first).toEqual({ imported: 1, merged: 0, skipped: 0, total: 1 });
  expect(stored.yph_local_playlists).toHaveLength(1);
  expect(stored.yph_local_playlists[0].id).toBe("local-keep-id");

  // Re-importing the same playlist without an ID (legacy export) must skip instead of duplicating
  const second = await window.importPlaylists([
    { title: "Saved Mix", videos: ["dQw4w9WgXcQ", "9bZkp7q19f0"], timestamp: 200 },
  ]);
  expect(second).toEqual({ imported: 0, merged: 0, skipped: 1, total: 1 });
  expect(stored.yph_local_playlists).toHaveLength(1);

  // Importing with an additional video merges into the existing playlist cleanly
  const third = await window.importPlaylists([
    {
      title: "Saved Mix",
      videos: ["dQw4w9WgXcQ", "9bZkp7q19f0", "3JZ_D3ELwOQ"],
      timestamp: 300,
    },
  ]);
  expect(third).toEqual({ imported: 0, merged: 1, skipped: 0, total: 1 });
  expect(stored.yph_local_playlists).toHaveLength(1);
  expect(stored.yph_local_playlists[0].videos).toEqual([
    "dQw4w9WgXcQ",
    "9bZkp7q19f0",
    "3JZ_D3ELwOQ",
  ]);
});

it("creates a new YouTube playlist via POST (not PUT) when saving a new empty playlist while signed in", async () => {
  window.isSignedIn = vi.fn().mockResolvedValue(true);
  window.getSettings = vi.fn().mockResolvedValue({ defaultPrivacy: "private" });
  window.ytCreatePlaylist = vi.fn().mockResolvedValue("PLNEWID");
  window.ytUpdatePlaylist = vi.fn();
  window.initializeSyncState = vi.fn().mockResolvedValue(undefined);

  // A brand-new playlist carries a numeric Date.now() id and no isLocal flag.
  const playlist = { id: "1730000000000", title: "TEST API", videos: [], timestamp: 1 } as Playlist;

  const result = await window.savePlaylist(playlist, { syncToYoutube: true });

  expect(result).toBe("PLNEWID");
  expect(window.ytCreatePlaylist).toHaveBeenCalledTimes(1);
  expect(window.ytCreatePlaylist).toHaveBeenCalledWith("TEST API", "private");
  expect(window.ytUpdatePlaylist).not.toHaveBeenCalled();
});

it("creates a YouTube playlist when syncing a local playlist that lacks the isLocal flag", async () => {
  window.isSignedIn = vi.fn().mockResolvedValue(true);
  window.getSettings = vi.fn().mockResolvedValue({ defaultPrivacy: "private" });
  window.ytCreatePlaylist = vi.fn().mockResolvedValue("PLLOCAL");
  window.ytUpdatePlaylist = vi.fn();
  window.initializeSyncState = vi.fn().mockResolvedValue(undefined);

  // A playlist persisted by saveLocalPlaylist gets id local-<uuid> without isLocal.
  const playlist = {
    id: "local-11111111-1111-1111-1111-111111111111",
    title: "Local List",
    videos: [],
    timestamp: 1,
  } as Playlist;

  const result = await window.savePlaylist(playlist, { syncToYoutube: true });

  expect(result).toBe("PLLOCAL");
  expect(window.ytCreatePlaylist).toHaveBeenCalledTimes(1);
  expect(window.ytUpdatePlaylist).not.toHaveBeenCalled();
});

it("updates an existing YouTube playlist via PUT instead of creating a new one", async () => {
  window.isSignedIn = vi.fn().mockResolvedValue(true);
  window.getSettings = vi.fn().mockResolvedValue({ defaultPrivacy: "private" });
  window.ytCreatePlaylist = vi.fn();
  window.ytUpdatePlaylist = vi.fn().mockResolvedValue(undefined);
  window.ytGetPlaylistItems = vi.fn().mockResolvedValue([]);

  const playlist = { id: "PLexisting123", title: "Existing", videos: [], timestamp: 1 } as Playlist;

  const result = await window.savePlaylist(playlist, { syncToYoutube: true });

  expect(result).toBe("PLexisting123");
  expect(window.ytUpdatePlaylist).toHaveBeenCalledTimes(1);
  expect(window.ytUpdatePlaylist).toHaveBeenCalledWith("PLexisting123", "Existing");
  expect(window.ytCreatePlaylist).not.toHaveBeenCalled();
});

afterEach(() => vi.unstubAllGlobals());
