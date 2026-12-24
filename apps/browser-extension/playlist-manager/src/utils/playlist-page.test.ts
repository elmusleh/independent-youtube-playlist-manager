import { describe, expect, it } from "vitest";
import {
  cleanYouTubePlaylistTitle,
  extractPlaylistVideosFromInitialData,
  extractYouTubePlaylistId,
  normalizeScrapedPlaylistItems,
  parsePlaylistHtml,
} from "../../../shared/playlist-page.js";

describe("shared/playlist-page", () => {
  it("extracts YouTube playlist IDs across desktop, mobile, music, watch, and built-in lists", () => {
    expect(
      extractYouTubePlaylistId("https://www.youtube.com/playlist?list=PL1234567890abcdef")
    ).toBe("PL1234567890abcdef");
    expect(extractYouTubePlaylistId("https://m.youtube.com/playlist?list=PL_mobile_12345")).toBe(
      "PL_mobile_12345"
    );
    expect(extractYouTubePlaylistId("https://music.youtube.com/playlist?list=OLAK5uy_abc123")).toBe(
      "OLAK5uy_abc123"
    );
    expect(
      extractYouTubePlaylistId("https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=RDdQw4w9WgXcQ")
    ).toBe("RDdQw4w9WgXcQ");
    expect(extractYouTubePlaylistId("https://www.youtube.com/playlist?list=WL")).toBe("WL");
    expect(extractYouTubePlaylistId("https://www.youtube.com/playlist?list=LL")).toBe("LL");
    expect(extractYouTubePlaylistId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(extractYouTubePlaylistId("https://example.com/playlist?list=PL1234567890")).toBeNull();
  });

  it("cleans YouTube suffixes and notification counters from playlist titles", () => {
    expect(cleanYouTubePlaylistTitle("(3) Coding Mix - YouTube")).toBe("Coding Mix");
    expect(cleanYouTubePlaylistTitle("Focus Beats - YouTube Music")).toBe("Focus Beats");
    expect(cleanYouTubePlaylistTitle(" - YouTube")).toBe("Saved YouTube playlist");
    expect(cleanYouTubePlaylistTitle("")).toBe("Saved YouTube playlist");
  });

  it("extracts playlist title and videos from ytInitialData across renderer variants", () => {
    const initialData = {
      metadata: { playlistMetadataRenderer: { title: "Systems Engineering; Part 1" } },
      contents: {
        twoColumnBrowseResultsRenderer: {
          tabs: [
            {
              tabRenderer: {
                content: {
                  sectionListRenderer: {
                    contents: [
                      {
                        playlistVideoRenderer: {
                          videoId: "dQw4w9WgXcQ",
                          title: { runs: [{ text: "Video One" }] },
                          shortBylineText: { runs: [{ text: "Channel A" }] },
                          lengthText: { simpleText: "3:33" },
                        },
                      },
                      {
                        playlistPanelVideoRenderer: {
                          videoId: "9bZkp7q19f0",
                          title: { simpleText: "Video Two" },
                          longBylineText: { runs: [{ text: "Channel B" }] },
                          lengthText: { simpleText: "4:12" },
                        },
                      },
                      {
                        lockupViewModel: {
                          contentType: "LOCKUP_CONTENT_TYPE_VIDEO",
                          contentId: "jNQXAC9IVRw",
                          metadata: {
                            lockupMetadataViewModel: {
                              title: { content: "Video Three" },
                              metadata: {
                                contentMetadataViewModel: {
                                  metadataRows: [
                                    { metadataParts: [{ text: { content: "Channel C" } }] },
                                  ],
                                },
                              },
                            },
                          },
                        },
                      },
                      {
                        playlistVideoRenderer: {
                          videoId: "dQw4w9WgXcQ",
                          title: { simpleText: "Duplicate ignored" },
                        },
                      },
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    };

    const result = extractPlaylistVideosFromInitialData(initialData);
    expect(result.title).toBe("Systems Engineering; Part 1");
    expect(result.videos).toEqual([
      { id: "dQw4w9WgXcQ", title: "Video One", channel: "Channel A", durationLabel: "3:33" },
      { id: "9bZkp7q19f0", title: "Video Two", channel: "Channel B", durationLabel: "4:12" },
      { id: "jNQXAC9IVRw", title: "Video Three", channel: "Channel C", durationLabel: "" },
    ]);

    const html = `<html><head><script>var ytInitialData = ${JSON.stringify(initialData)};</script></head></html>`;
    expect(parsePlaylistHtml(html)).toEqual(result);
  });

  it("normalizes both object[] and legacy string[] scraped items", () => {
    expect(
      normalizeScrapedPlaylistItems([
        "dQw4w9WgXcQ",
        { id: "9bZkp7q19f0", title: " Title ", channel: " Chan ", durationLabel: "2:10" },
        "bad",
        "dQw4w9WgXcQ",
      ])
    ).toEqual([
      { id: "dQw4w9WgXcQ", title: "", channel: "", durationLabel: "" },
      { id: "9bZkp7q19f0", title: "Title", channel: "Chan", durationLabel: "2:10" },
    ]);
  });
});
