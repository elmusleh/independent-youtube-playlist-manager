import { describe, expect, it } from "vitest";
import { reconcileUnsyncedLocalPlaylists } from "./playlist-reconcile";
import type { Playlist } from "./playlists";

describe("reconcileUnsyncedLocalPlaylists", () => {
  it("reconciles 62 unsynced imported local duplicates against remote canonical IDs with zero overrides", () => {
    const local: Playlist[] = Array.from({ length: 62 }, (_, i) => ({
      id: `local-imported-${i}`,
      title: `Playlist ${i}`,
      videos: [`vidA_${i}`, `vidB_${i}`],
      timestamp: 2000,
    }));
    const remote: Playlist[] = Array.from({ length: 62 }, (_, i) => ({
      id: `local-phone-${i}`,
      title: `Playlist ${i}`,
      videos: [`vidA_${i}`, `vidB_${i}`],
      timestamp: 1000,
    }));

    const result = reconcileUnsyncedLocalPlaylists(local, remote, new Set());
    expect(result.reconciledCount).toBe(62);
    expect(result.droppedLocalIds.size).toBe(62);
    expect(result.mergedOverrides.size).toBe(0);
    expect(result.relinkedIds.get("local-imported-0")).toBe("local-phone-0");
    expect(result.relinkedIds.get("local-imported-61")).toBe("local-phone-61");
  });

  it("never reconciles playlists that already have sync shadows", () => {
    const local: Playlist[] = [{ id: "local-synced", title: "Music", videos: ["v1", "v2"] }];
    const remote: Playlist[] = [{ id: "local-remote", title: "Music", videos: ["v1", "v2"] }];

    const result = reconcileUnsyncedLocalPlaylists(local, remote, new Set(["local-synced"]));
    expect(result.reconciledCount).toBe(0);
    expect(result.droppedLocalIds.size).toBe(0);
  });

  it("adopts remote ID without pushing when local backup is an older subset of remote", () => {
    const local: Playlist[] = [{ id: "local-old", title: "Watch Later", videos: ["v1", "v2"] }];
    const remote: Playlist[] = [
      { id: "local-cloud", title: "Watch Later", videos: ["v1", "v2", "v3"] },
    ];

    const result = reconcileUnsyncedLocalPlaylists(local, remote, new Set());
    expect(result.droppedLocalIds.has("local-old")).toBe(true);
    expect(result.relinkedIds.get("local-old")).toBe("local-cloud");
    expect(result.mergedOverrides.size).toBe(0);
  });

  it("merges extra local videos into remote canonical ID when same title has >= 50% overlap", () => {
    const local: Playlist[] = [
      { id: "local-imp", title: "Tech", videos: ["v1", "v2", "v-local-only"], revision: 1 },
    ];
    const remote: Playlist[] = [
      { id: "local-cloud", title: "Tech", videos: ["v1", "v2", "v-remote-only"], revision: 2 },
    ];

    const result = reconcileUnsyncedLocalPlaylists(local, remote, new Set());
    expect(result.droppedLocalIds.has("local-imp")).toBe(true);
    expect(result.relinkedIds.get("local-imp")).toBe("local-cloud");
    const merged = result.mergedOverrides.get("local-cloud");
    expect(merged).toBeDefined();
    expect(merged?.id).toBe("local-cloud");
    expect(merged?.videos).toEqual(["v1", "v2", "v-remote-only", "v-local-only"]);
  });

  it("keeps distinct playlists with the same title when videos do not overlap", () => {
    const local: Playlist[] = [{ id: "local-a", title: "Favorites", videos: ["a1", "a2"] }];
    const remote: Playlist[] = [{ id: "local-b", title: "Favorites", videos: ["b1", "b2"] }];

    const result = reconcileUnsyncedLocalPlaylists(local, remote, new Set());
    expect(result.reconciledCount).toBe(0);
    expect(result.droppedLocalIds.size).toBe(0);
  });
});
