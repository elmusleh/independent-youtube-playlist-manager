import { describe, expect, it } from "vitest";
import {
  buildExportFilename,
  parseImportedPlaylistsFile,
  serializePlaylists,
} from "./playlist-export";
import type { PlaylistExport } from "../types/model";

const sample: PlaylistExport[] = [
  {
    title: 'Focus, "Deep" Work',
    videos: ["dQw4w9WgXcQ", "abcdefghijk"],
    timestamp: 1700000000000,
    metadata: {
      dQw4w9WgXcQ: {
        videoId: "dQw4w9WgXcQ",
        title: "=SUM(A1), Live",
        channel: "Artist, Inc.",
        durationSeconds: 213,
        durationISO: "PT3M33S",
        viewCount: 1500000,
        publishedAt: "2020-01-01T00:00:00Z",
      } as any,
    },
  },
];

describe("playlist-export serialization & import round-trips", () => {
  it("serializes JSON cleanly and builds single vs multi filenames", () => {
    const out = serializePlaylists(sample, "json");
    expect(out.extension).toBe("json");
    expect(JSON.parse(out.content)).toEqual(sample);
    expect(buildExportFilename(sample, "csv")).toBe("focus-deep-work.csv");
    expect(buildExportFilename([...sample, ...sample], "m3u")).toBe("playlists-export.m3u");
  });

  it("serializes RFC-4180 CSV with formula neutralization and re-imports it cleanly", () => {
    const out = serializePlaylists(sample, "csv");
    expect(out.extension).toBe("csv");
    expect(out.content.startsWith("\uFEFFplaylist_title,position,video_id,url,")).toBe(true);
    expect(out.content).toContain('"\'=SUM(A1), Live"');
    expect(out.content).toContain('"Artist, Inc."');

    const parsed = parseImportedPlaylistsFile(out.content, "export.csv");
    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toBe('Focus, "Deep" Work');
    expect(parsed[0].videos).toEqual(["dQw4w9WgXcQ", "abcdefghijk"]);
    expect((parsed[0].metadata as any).dQw4w9WgXcQ.durationSeconds).toBe(213);
    expect((parsed[0].metadata as any).dQw4w9WgXcQ.durationISO).toBe("PT3M33S");
    expect((parsed[0].metadata as any).dQw4w9WgXcQ.viewCount).toBe(1500000);
    expect((parsed[0].metadata as any).dQw4w9WgXcQ.publishedAt).toBe("2020-01-01T00:00:00Z");
  });

  it("emits -1 in M3U #EXTINF when durationSeconds is 0 or missing and rejects malformed JSON exports", () => {
    const zeroDur: PlaylistExport[] = [
      {
        title: "Live & Unknown",
        videos: ["dQw4w9WgXcQ"],
        timestamp: 1700000000000,
        metadata: {
          dQw4w9WgXcQ: {
            title: "Live Stream",
            channel: "Streamer",
            durationISO: "LIVE",
            durationSeconds: 0,
          },
        },
      },
    ];
    const m3u = serializePlaylists(zeroDur, "m3u");
    expect(m3u.content).toContain("#EXTINF:-1,Streamer - Live Stream");

    expect(() => parseImportedPlaylistsFile("[1, 2, 3]", "bad.json")).toThrow(
      "Invalid JSON playlist export."
    );
    expect(() => parseImportedPlaylistsFile('[{"title":"No videos"}]', "bad.json")).toThrow(
      "Invalid JSON playlist export."
    );
  });

  it("serializes Extended M3U with #PLAYLIST and #EXTINF and re-imports it cleanly", () => {
    const out = serializePlaylists(sample, "m3u");
    expect(out.extension).toBe("m3u");
    expect(out.content).toContain("#EXTM3U");
    expect(out.content).toContain('#PLAYLIST:Focus, "Deep" Work');
    expect(out.content).toContain("#EXTINF:213,Artist, Inc. - =SUM(A1), Live");
    expect(out.content).toContain("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(out.content).toContain("#EXTINF:-1,abcdefghijk");

    const parsed = parseImportedPlaylistsFile(out.content, "focus.m3u");
    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toBe('Focus, "Deep" Work');
    expect(parsed[0].videos).toEqual(["dQw4w9WgXcQ", "abcdefghijk"]);
    expect((parsed[0].metadata as any).dQw4w9WgXcQ.channel).toBe("Artist, Inc.");
    expect((parsed[0].metadata as any).dQw4w9WgXcQ.durationSeconds).toBe(213);
  });
});
