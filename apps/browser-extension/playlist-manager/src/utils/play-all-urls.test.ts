import { describe, expect, it } from "vitest";
import {
  buildPlayAllPlan,
  clampWatchVideosChunkSize,
  MAX_AUTO_OPEN_TABS,
  MAX_WATCH_VIDEOS_PER_TAB,
} from "./play-all-urls";

const makeIds = (n: number) =>
  Array.from({ length: n }, (_, i) => `vid${String(i).padStart(8, "0")}`);

describe("buildPlayAllPlan", () => {
  it("caps large local playlists (e.g. 1,916 videos) at 50 IDs to avoid Google 400 URL overflow", () => {
    const ids = makeIds(1916);
    const plan = buildPlayAllPlan({
      videoIds: ids,
      playlistId: "local-islamic",
      chunkEnabled: false,
    });

    expect(plan.urls).toHaveLength(1);
    expect(plan.totalValidVideos).toBe(1916);
    expect(plan.queuedVideos).toBe(MAX_WATCH_VIDEOS_PER_TAB);
    expect(plan.truncatedVideos).toBe(1866);
    expect(plan.urls[0].length).toBeLessThan(800);
    expect(plan.urls[0]).toContain("#yph_local_list=local-islamic");
    expect(plan.urls[0]).toContain(ids[0]);
    expect(plan.urls[0]).toContain(ids[49]);
    expect(plan.urls[0]).not.toContain(ids[50]);
  });

  it("uses native &list= URL for synced remote playlists when chunking is disabled", () => {
    const ids = makeIds(250);
    const plan = buildPlayAllPlan({
      videoIds: ids,
      playlistId: "PLremote123456",
      chunkEnabled: false,
    });

    expect(plan.urls).toEqual([`https://www.youtube.com/watch?v=${ids[0]}&list=PLremote123456`]);
    expect(plan.queuedVideos).toBe(250);
    expect(plan.truncatedVideos).toBe(0);
  });

  it("clamps chunk size to 50 and limits simultaneously opened tabs to MAX_AUTO_OPEN_TABS", () => {
    const ids = makeIds(1916);
    const plan = buildPlayAllPlan({
      videoIds: ids,
      playlistId: "local-big",
      chunkEnabled: true,
      chunkSize: 200,
    });

    expect(plan.effectiveChunkSize).toBe(50);
    expect(plan.urls).toHaveLength(MAX_AUTO_OPEN_TABS);
    expect(plan.queuedVideos).toBe(500);
    expect(plan.truncatedVideos).toBe(1416);
    expect(plan.urls[0]).toContain("#yph_local_list=local-big");
    expect(plan.urls[1]).toContain("#yph_local_list=local-big");
  });

  it("filters out malformed video IDs before building watch_videos URL", () => {
    const plan = buildPlayAllPlan({
      videoIds: ["validId1234", "bad&param=1", "", "anotherGood"],
      playlistId: "local-clean",
    });

    expect(plan.totalValidVideos).toBe(2);
    expect(plan.urls[0]).toBe(
      "https://www.youtube.com/watch_videos?video_ids=validId1234,anotherGood#yph_local_list=local-clean"
    );
  });

  it("honors custom youtubeServiceURL and URI-encodes playlist IDs on native remote and local playlists", () => {
    const ids = makeIds(3);
    const remotePlan = buildPlayAllPlan({
      videoIds: ids,
      playlistId: "PL test&id=1",
      youtubeServiceURL: "https://music.youtube.com/",
      chunkEnabled: false,
    });
    expect(remotePlan.urls).toEqual([
      `https://music.youtube.com/watch?v=${ids[0]}&list=PL%20test%26id%3D1`,
    ]);

    const localPlan = buildPlayAllPlan({
      videoIds: ids,
      playlistId: "local-a&b",
      youtubeServiceURL: "https://m.youtube.com/",
      chunkEnabled: true,
      chunkSize: 2,
    });
    expect(localPlan.urls).toHaveLength(2);
    expect(localPlan.urls[0]).toBe(
      `https://m.youtube.com/watch_videos?video_ids=${ids[0]},${ids[1]}#yph_local_list=local-a%26b`
    );
    expect(localPlan.urls[1]).toBe(
      `https://m.youtube.com/watch_videos?video_ids=${ids[2]}#yph_local_list=local-a%26b`
    );
  });

  it("clamps chunk size bounds cleanly", () => {
    expect(clampWatchVideosChunkSize(0)).toBe(50);
    expect(clampWatchVideosChunkSize(-5)).toBe(50);
    expect(clampWatchVideosChunkSize(12.9)).toBe(12);
    expect(clampWatchVideosChunkSize(500)).toBe(50);
  });
});
