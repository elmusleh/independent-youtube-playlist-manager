import { afterEach, describe, expect, it, vi } from "vitest";

function stubBrowserStorage(initial = {}) {
  const store = structuredClone(initial);
  vi.stubGlobal("browser", {
    runtime: {
      onMessage: { addListener: vi.fn() },
      getURL: vi.fn((p) => `chrome-extension://test/${String(p).replace(/^\//, "")}`),
    },
    action: {
      setBadgeText: vi.fn(),
      setBadgeBackgroundColor: vi.fn(),
    },
    storage: {
      local: {
        get: vi.fn(async (key) => ({ [key]: store[key] })),
        set: vi.fn(async (obj) => {
          Object.assign(store, obj);
        }),
      },
    },
  });
  return store;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("background saveHistory sticky completion", () => {
  it("records in-progress playback and transitions to completed cleanly", async () => {
    const store = stubBrowserStorage();
    const { saveHistory } = await import("../../../background/history.js");

    await saveHistory("dQw4w9WgXcQ", 45, 200, "Demo Video", "Demo Channel", false);
    expect(store.local_yt_history.dQw4w9WgXcQ).toMatchObject({
      title: "Demo Video",
      channel: "Demo Channel",
      timestamp: 45,
      duration: 200,
      isCompleted: false,
    });

    await saveHistory("dQw4w9WgXcQ", 199, 200, "Demo Video", "Demo Channel", true);
    expect(store.local_yt_history.dQw4w9WgXcQ).toMatchObject({
      timestamp: 199,
      duration: 200,
      isCompleted: true,
    });
  });

  it("preserves completed status and max timestamp when a completed video is briefly reopened", async () => {
    const store = stubBrowserStorage({
      local_yt_history: {
        dQw4w9WgXcQ: {
          title: "Finished Lecture",
          channel: "Academy",
          timestamp: 595,
          duration: 600,
          isCompleted: true,
          lastWatchedAt: 1_000,
        },
      },
    });
    const { saveHistory } = await import("../../../background/history.js");

    await saveHistory("dQw4w9WgXcQ", 8, 600, "Finished Lecture", "Academy", false);
    expect(store.local_yt_history.dQw4w9WgXcQ).toMatchObject({
      title: "Finished Lecture",
      channel: "Academy",
      timestamp: 595,
      duration: 600,
      isCompleted: true,
    });
    expect(store.local_yt_history.dQw4w9WgXcQ.lastWatchedAt).toBeGreaterThan(1_000);
  });
});
