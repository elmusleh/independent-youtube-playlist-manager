import { describe, expect, it } from "vitest";
import {
  findDuplicatePlaylistGroups,
  formatImportSummaryMessage,
  planPlaylistImport,
} from "./playlist-dedup";
import type { Playlist, PlaylistExport } from "../types/model";

const mkLocal = (
  id: string,
  title: string,
  videos: string[],
  extra: Partial<Playlist> = {}
): Playlist => ({
  id,
  title,
  videos,
  timestamp: 1000,
  isLocal: true,
  ...extra,
});

describe("planPlaylistImport", () => {
  it("preserves valid local-* IDs when importing into an empty library", () => {
    const incoming: PlaylistExport[] = [
      { id: "local-orig-1", title: "Music", videos: ["v1", "v2"], timestamp: 2000 },
      { id: "PL_youtube_id", title: "From YT", videos: ["v3"], timestamp: 2000 },
    ];
    const plan = planPlaylistImport([], incoming);
    expect(plan.summary).toEqual({ imported: 2, merged: 0, skipped: 0, total: 2 });
    expect(plan.toCreate[0].id).toBe("local-orig-1");
    expect(plan.toCreate[1].id).toBe("");
  });

  it("skips exact duplicates by ID and by content (legacy ID-less JSON/CSV/M3U)", () => {
    const existing = [
      mkLocal("local-1", "Watch Later", ["v1", "v2"]),
      mkLocal("local-2", "Coding Talks", ["v3", "v4"]),
    ];
    const incoming: PlaylistExport[] = [
      { id: "local-1", title: "Watch Later", videos: ["v1", "v2"], timestamp: 3000 },
      { title: "  coding   talks ", videos: ["v4", "v3"], timestamp: 3000 },
    ];
    const plan = planPlaylistImport(existing, incoming);
    expect(plan.summary).toEqual({ imported: 0, merged: 0, skipped: 2, total: 2 });
    expect(plan.toCreate).toHaveLength(0);
    expect(plan.toUpdate).toHaveLength(0);
  });

  it("merges missing videos when ID matches or same title has >= 50% overlap", () => {
    const existing = [
      mkLocal("local-1", "Music", ["v1", "v2"]),
      mkLocal("local-2", "Podcasts", ["p1", "p2"]),
    ];
    const incoming: PlaylistExport[] = [
      { id: "local-1", title: "Music", videos: ["v1", "v2", "v3"], timestamp: 3000 },
      { title: "Podcasts", videos: ["p2", "p3"], timestamp: 4000 },
    ];
    const plan = planPlaylistImport(existing, incoming);
    expect(plan.summary).toEqual({ imported: 0, merged: 2, skipped: 0, total: 2 });
    expect(plan.toCreate).toHaveLength(0);
    expect(plan.toUpdate).toHaveLength(2);
    expect(plan.toUpdate.find((p) => p.id === "local-1")?.videos).toEqual(["v1", "v2", "v3"]);
    expect(plan.toUpdate.find((p) => p.id === "local-2")?.videos).toEqual(["p1", "p2", "p3"]);
  });

  it("skips older backup subset and avoids merging disjoint playlists with the same title", () => {
    const existing = [
      mkLocal("local-1", "Favorites", ["v1", "v2", "v3"]),
      mkLocal("local-2", "Untitled Playlist", ["a1", "a2"]),
    ];
    const incoming: PlaylistExport[] = [
      { title: "Favorites", videos: ["v1", "v2"], timestamp: 500 },
      { title: "Untitled Playlist", videos: ["b1", "b2"], timestamp: 2000 },
    ];
    const plan = planPlaylistImport(existing, incoming);
    expect(plan.summary).toEqual({ imported: 1, merged: 0, skipped: 1, total: 2 });
    expect(plan.toCreate).toHaveLength(1);
    expect(plan.toCreate[0].videos).toEqual(["b1", "b2"]);
  });

  it("deduplicates identical entries within the same import file", () => {
    const incoming: PlaylistExport[] = [
      { title: "Study", videos: ["v1", "v2"], timestamp: 1000 },
      { title: "Study", videos: ["v1", "v2"], timestamp: 2000 },
    ];
    const plan = planPlaylistImport([], incoming);
    expect(plan.summary).toEqual({ imported: 1, merged: 0, skipped: 1, total: 2 });
    expect(plan.toCreate).toHaveLength(1);
  });
});

describe("findDuplicatePlaylistGroups", () => {
  it("groups exact local duplicates and picks canonical copy by favorite > pinned > revision > timestamp", () => {
    const playlists: Playlist[] = [
      mkLocal("local-dup-new", "Music", ["v1", "v2"], { timestamp: 5000, revision: 1 }),
      mkLocal("local-fav", "Music", ["v2", "v1"], { timestamp: 9000, revision: 1 }),
      mkLocal("local-older", "Study", ["s1"], { timestamp: 1000, revision: 1 }),
      mkLocal("local-newer", "Study", ["s1"], { timestamp: 2000, revision: 1 }),
      mkLocal("local-unique", "Unique", ["u1"]),
      { id: "PL_yt_1", title: "Music", videos: ["v1", "v2"], timestamp: 100, isLocal: false },
    ];

    const groups = findDuplicatePlaylistGroups(playlists, {
      favoriteId: "local-fav",
      pinnedIds: [],
    });

    expect(groups).toHaveLength(2);
    const music = groups.find((g) => g.title === "Music")!;
    expect(music.keep.id).toBe("local-fav");
    expect(music.duplicates.map((p) => p.id)).toEqual(["local-dup-new"]);

    const study = groups.find((g) => g.title === "Study")!;
    expect(study.keep.id).toBe("local-older");
    expect(study.duplicates.map((p) => p.id)).toEqual(["local-newer"]);
  });
});

describe("formatImportSummaryMessage", () => {
  it("formats clear summaries for all-skipped and mixed outcomes", () => {
    expect(formatImportSummaryMessage({ imported: 0, merged: 0, skipped: 62, total: 62 })).toBe(
      "All 62 playlists already exist — no duplicates created."
    );
    expect(formatImportSummaryMessage({ imported: 2, merged: 1, skipped: 5, total: 8 })).toBe(
      "Import complete: 2 imported, 1 merged, 5 identical skipped."
    );
  });
});
