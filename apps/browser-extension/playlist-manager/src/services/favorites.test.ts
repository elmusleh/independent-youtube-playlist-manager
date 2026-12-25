import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isFavorite,
  moveFavorite,
  pruneDeletedFavorites,
  removeDeletedFavorites,
  resolveFavoritePlaylists,
  sanitizeFavoriteIds,
  toggleFavorite,
} from "./favorites";

describe("sanitizeFavoriteIds", () => {
  it("returns an empty list for non-array input", () => {
    expect(sanitizeFavoriteIds(null)).toEqual([]);
    expect(sanitizeFavoriteIds(undefined)).toEqual([]);
    expect(sanitizeFavoriteIds("PLabc")).toEqual([]);
    expect(sanitizeFavoriteIds(42)).toEqual([]);
    expect(sanitizeFavoriteIds({ 0: "PLabc" })).toEqual([]);
  });

  it("drops non-string entries and empties while preserving order", () => {
    expect(sanitizeFavoriteIds(["PLa", 1, "PLb", "", null, "PLc", undefined])).toEqual([
      "PLa",
      "PLb",
      "PLc",
    ]);
  });

  it("de-duplicates while keeping the first occurrence", () => {
    expect(sanitizeFavoriteIds(["PLa", "PLb", "PLa", "PLc", "PLb"])).toEqual(["PLa", "PLb", "PLc"]);
  });
});

describe("isFavorite", () => {
  it("matches membership", () => {
    expect(isFavorite(["PLa"], "PLa")).toBe(true);
    expect(isFavorite(["PLa"], "PLb")).toBe(false);
    expect(isFavorite(null, "PLa")).toBe(false);
    expect(isFavorite(undefined, "PLa")).toBe(false);
  });
});

describe("toggleFavorite", () => {
  it("adds a new favorite at the end", () => {
    expect(toggleFavorite(["PLa"], "PLb")).toEqual(["PLa", "PLb"]);
    expect(toggleFavorite([], "PLa")).toEqual(["PLa"]);
  });

  it("removes an existing favorite", () => {
    expect(toggleFavorite(["PLa", "PLb"], "PLa")).toEqual(["PLb"]);
  });

  it("is stable for non-array input", () => {
    expect(toggleFavorite(undefined, "PLa")).toEqual(["PLa"]);
  });
});

describe("moveFavorite", () => {
  it("moves an item down", () => {
    expect(moveFavorite(["PLa", "PLb", "PLc"], 0, 1)).toEqual(["PLb", "PLa", "PLc"]);
  });

  it("moves an item up", () => {
    expect(moveFavorite(["PLa", "PLb", "PLc"], 2, -1)).toEqual(["PLa", "PLc", "PLb"]);
  });

  it("is a no-op at the boundaries", () => {
    expect(moveFavorite(["PLa", "PLb"], 0, -1)).toEqual(["PLa", "PLb"]);
    expect(moveFavorite(["PLa", "PLb"], 1, 1)).toEqual(["PLa", "PLb"]);
    expect(moveFavorite([], 0, 1)).toEqual([]);
  });
});

describe("removeDeletedFavorites & pruneDeletedFavorites", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("drops deleted ids and optionally clears all local ids", () => {
    expect(removeDeletedFavorites(["local-1", "PLa", "local-2"], ["local-1"])).toEqual([
      "PLa",
      "local-2",
    ]);
    expect(
      removeDeletedFavorites(["local-1", "PLa", "local-2"], [], { clearAllLocal: true })
    ).toEqual(["PLa"]);
  });

  it("prunes deleted ids from favoritePlaylistIds and clears matching watchLaterPlaylistId", async () => {
    const storeObject = vi.fn().mockResolvedValue(undefined);
    const invalidateCacheAndNotify = vi.fn();
    (window as any).getSettings = vi.fn().mockResolvedValue({
      favoritePlaylistIds: ["local-1", "local-2", "PLkeep"],
      watchLaterPlaylistId: "local-1",
    });
    (window as any).storeObject = storeObject;
    (window as any).invalidateCacheAndNotify = invalidateCacheAndNotify;

    await pruneDeletedFavorites(["local-1"]);

    expect(storeObject).toHaveBeenCalledWith("favoritePlaylistIds", ["local-2", "PLkeep"]);
    expect(storeObject).toHaveBeenCalledWith("watchLaterPlaylistId", null);
    expect(invalidateCacheAndNotify).toHaveBeenCalledTimes(1);
  });

  it("self-heals orphaned local pins during resolve without pruning signed-out remote pins", async () => {
    const storeObject = vi.fn().mockResolvedValue(undefined);
    (window as any).getSettings = vi.fn().mockResolvedValue({
      favoritePlaylistIds: ["local-gone", "local-live", "PLremote"],
      watchLaterPlaylistId: null,
    });
    (window as any).storeObject = storeObject;
    (window as any).invalidateCacheAndNotify = vi.fn();
    (window as any).getPlaylist = vi.fn(async (id: string) =>
      id === "local-live" ? { id, title: "Live", videos: ["abcdefghijk"], isLocal: true } : null
    );

    const resolved = await resolveFavoritePlaylists(["local-gone", "local-live", "PLremote"]);
    await Promise.resolve();
    await Promise.resolve();

    expect(resolved.map((p) => p.id)).toEqual(["local-live"]);
    expect(storeObject).toHaveBeenCalledWith("favoritePlaylistIds", ["local-live", "PLremote"]);
  });
});
