import { describe, expect, it } from "vitest";
import { computeWatchProgress } from "./watch-progress";

describe("computeWatchProgress", () => {
  it("returns null for missing or zero-progress entries", () => {
    expect(computeWatchProgress(undefined)).toBeNull();
    expect(computeWatchProgress(null)).toBeNull();
    expect(computeWatchProgress({ timestamp: 0, duration: 120, isCompleted: false })).toBeNull();
  });

  it("marks completed entries as 100% Watched", () => {
    expect(computeWatchProgress({ timestamp: 118, duration: 120, isCompleted: true })).toEqual({
      percent: 100,
      isCompleted: true,
      watchedSeconds: 118,
      durationSeconds: 120,
      label: "Watched",
    });
  });

  it("computes rounded watch percentage using entry duration or fallback duration", () => {
    expect(computeWatchProgress({ timestamp: 64, duration: 100, isCompleted: false })).toEqual({
      percent: 64,
      isCompleted: false,
      watchedSeconds: 64,
      durationSeconds: 100,
      label: "Watched 64%",
    });

    expect(computeWatchProgress({ timestamp: 30, duration: 0, isCompleted: false }, 120)).toEqual({
      percent: 25,
      isCompleted: false,
      watchedSeconds: 30,
      durationSeconds: 120,
      label: "Watched 25%",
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
  });

  it("falls back to 'In progress' when timestamp exists without known duration", () => {
    const result = computeWatchProgress({ timestamp: 45, duration: 0, isCompleted: false });
    expect(result?.label).toBe("In progress");
    expect(result?.percent).toBe(0);
  });
});
