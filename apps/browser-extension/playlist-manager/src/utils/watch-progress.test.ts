import { describe, expect, it } from "vitest";
import {
  computePlaylistWatchProgress,
  computeWatchProgress,
  formatWatchTime,
} from "./watch-progress";

describe("formatWatchTime", () => {
  it("formats seconds into m:ss and h:mm:ss cleanly", () => {
    expect(formatWatchTime(0)).toBe("0:00");
    expect(formatWatchTime(-5)).toBe("0:00");
    expect(formatWatchTime(65)).toBe("1:05");
    expect(formatWatchTime(3661)).toBe("1:01:01");
  });
});

describe("computeWatchProgress", () => {
  it("returns null for missing or zero-progress entries", () => {
    expect(computeWatchProgress(undefined)).toBeNull();
    expect(computeWatchProgress(null)).toBeNull();
    expect(computeWatchProgress({ timestamp: 0, duration: 120, isCompleted: false })).toBeNull();
  });

  it("marks completed entries as 100% Watched with playtime metadata", () => {
    expect(computeWatchProgress({ timestamp: 118, duration: 120, isCompleted: true })).toEqual({
      percent: 100,
      isCompleted: true,
      watchedSeconds: 118,
      durationSeconds: 120,
      label: "Watched",
      playtimeLabel: "2:00",
      compactPlaytime: "2:00",
      tooltip: "Watched completely (2:00)",
    });
  });

  it("computes rounded watch percentage and playtime using entry or fallback duration", () => {
    expect(computeWatchProgress({ timestamp: 64, duration: 100, isCompleted: false })).toEqual({
      percent: 64,
      isCompleted: false,
      watchedSeconds: 64,
      durationSeconds: 100,
      label: "Watched 64%",
      playtimeLabel: "1:04 / 1:40",
      compactPlaytime: "1:04",
      tooltip: "Watched 64% (1:04 / 1:40)",
    });

    expect(computeWatchProgress({ timestamp: 30, duration: 0, isCompleted: false }, 120)).toEqual({
      percent: 25,
      isCompleted: false,
      watchedSeconds: 30,
      durationSeconds: 120,
      label: "Watched 25%",
      playtimeLabel: "0:30 / 2:00",
      compactPlaytime: "0:30",
      tooltip: "Watched 25% (0:30 / 2:00)",
    });
  });

  it("promotes entries meeting the completion threshold to Watched", () => {
    const result = computeWatchProgress(
      { timestamp: 99, duration: 100, isCompleted: false },
      0,
      99
    );
    expect(result?.isCompleted).toBe(true);
    expect(result?.percent).toBe(100);
    expect(result?.label).toBe("Watched");
    expect(result?.tooltip).toBe("Watched completely (1:40)");
  });

  it("falls back to 'In progress' with playtime when duration is unknown", () => {
    const result = computeWatchProgress({ timestamp: 45, duration: 0, isCompleted: false });
    expect(result?.label).toBe("In progress");
    expect(result?.percent).toBe(0);
    expect(result?.compactPlaytime).toBe("0:45");
    expect(result?.tooltip).toBe("In progress (0:45)");
  });

  it("supports legacy t/dur history fields cleanly", () => {
    expect(computeWatchProgress({ t: 20, dur: 120 })).toMatchObject({
      percent: 17,
      isCompleted: false,
      label: "Watched 17%",
      compactPlaytime: "0:20",
      playtimeLabel: "0:20 / 2:00",
    });
  });
});

describe("computePlaylistWatchProgress", () => {
  it("returns null when playlist is empty or has no watched videos", () => {
    expect(computePlaylistWatchProgress([], {})).toBeNull();
    expect(computePlaylistWatchProgress(["v1", "v2"], {})).toBeNull();
    expect(
      computePlaylistWatchProgress(["v1"], { v1: { timestamp: 0, duration: 100 } })
    ).toBeNull();
  });

  it("computes duration-weighted playlist progress and total playtime when durations are known", () => {
    const progress = computePlaylistWatchProgress(
      ["v1", "v2", "v3"],
      {
        v1: { timestamp: 118, duration: 120, isCompleted: true },
        v2: { timestamp: 60, duration: 180, isCompleted: false },
      },
      { v1: 120, v2: 180, v3: 300 }
    );
    expect(progress).toEqual({
      totalVideos: 3,
      completedVideos: 1,
      startedVideos: 2,
      percent: 30,
      isCompleted: false,
      watchedSeconds: 180,
      totalDurationSeconds: 600,
      hasFullDuration: true,
      label: "1/3 · 30%",
      summaryLabel: "1/3 watched · 30%",
      playtimeLabel: "3:00 / 10:00",
      tooltip: "1/3 watched · 30% (3:00 / 10:00)",
    });
  });

  it("falls back to per-video percentage average and watched playtime when some durations are missing", () => {
    const progress = computePlaylistWatchProgress(["v1", "v2"], {
      v1: { timestamp: 50, duration: 100, isCompleted: false },
    });
    expect(progress).toMatchObject({
      totalVideos: 2,
      completedVideos: 0,
      startedVideos: 1,
      percent: 25,
      isCompleted: false,
      hasFullDuration: false,
      label: "0/2 · 25%",
      playtimeLabel: "0:50 watched",
    });
  });

  it("marks playlist Completed at 100% when all videos are completed", () => {
    const progress = computePlaylistWatchProgress(
      ["v1", "v2"],
      {
        v1: { timestamp: 120, duration: 120, isCompleted: true },
        v2: { timestamp: 179, duration: 180, isCompleted: false },
      },
      undefined,
      99
    );
    expect(progress).toMatchObject({
      totalVideos: 2,
      completedVideos: 2,
      percent: 100,
      isCompleted: true,
      label: "Completed",
      summaryLabel: "Completed (2/2)",
      playtimeLabel: "5:00 / 5:00",
    });
  });
});
