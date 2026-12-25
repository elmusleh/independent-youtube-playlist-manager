import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildConnectedDeviceList,
  formatDeviceLabel,
  removeSyncedDeviceLocally,
  STALE_DEVICE_DAYS,
} from "./device-info";
import type { DeviceRecord } from "./adapters/devices";

describe("device-info helpers", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("parses friendly browser and OS labels from userAgent and platform", () => {
    expect(
      formatDeviceLabel({
        userAgent: "Mozilla/5.0 (Android 14; Mobile; rv:142.0) Gecko/142.0 Firefox/142.0",
        platform: "Linux armv8l",
      })
    ).toEqual({ label: "Firefox on Android", browser: "Firefox", os: "Android", kind: "mobile" });

    expect(
      formatDeviceLabel({
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
        platform: "Win32",
      })
    ).toEqual({ label: "Edge on Windows", browser: "Edge", os: "Windows", kind: "desktop" });

    expect(
      formatDeviceLabel({
        name: "Work Laptop",
        userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0.0.0",
        platform: "Linux x86_64",
      })
    ).toEqual({ label: "Work Laptop", browser: "Chrome", os: "Linux", kind: "desktop" });
  });

  it("orders current device first, marks stale devices, and synthesizes current device if needed", () => {
    const now = Date.UTC(2026, 11, 25, 12, 0, 0);
    const staleTs = now - (STALE_DEVICE_DAYS + 2) * 24 * 60 * 60 * 1000;
    const recentTs = now - 60_000;

    const stored: DeviceRecord[] = [
      {
        deviceId: "old-browser-1111",
        platform: "Linux x86_64",
        userAgent: "Chrome/120.0.0.0",
        lastSeen: staleTs,
      },
      {
        deviceId: "phone-2222",
        platform: "Android",
        userAgent: "Mozilla/5.0 (Android 14; Mobile) Firefox/142.0",
        lastSeen: recentTs,
      },
    ];

    const list = buildConnectedDeviceList(stored, "current-3333", now, now);
    expect(list.map((d) => d.deviceId)).toEqual(["current-3333", "phone-2222", "old-browser-1111"]);
    expect(list[0].isCurrent).toBe(true);
    expect(list[0].isStale).toBe(false);
    expect(list[1].isStale).toBe(false);
    expect(list[2].isStale).toBe(true);
    expect(list[2].shortId).toBe("old-brow");
  });

  it("removes a target inactive device from storage and refuses removing the current device", async () => {
    const store: Record<string, any> = {
      yph_sync_devices: [
        { deviceId: "dev-a", platform: "Linux", userAgent: "Chrome/130", lastSeen: 1000 },
        { deviceId: "dev-old", platform: "Linux", userAgent: "Chrome/120", lastSeen: 500 },
      ],
    };
    vi.stubGlobal("browser", {
      storage: {
        local: {
          get: async (k: string) => ({ [k]: structuredClone(store[k]) }),
          set: async (o: Record<string, any>) => Object.assign(store, structuredClone(o)),
        },
      },
    });

    await expect(removeSyncedDeviceLocally("dev-a", "dev-a")).rejects.toThrow(
      /Cannot remove the current device/
    );

    const remaining = await removeSyncedDeviceLocally("dev-old", "dev-a");
    expect(remaining.map((d) => d.deviceId)).toEqual(["dev-a"]);
    expect(store.yph_sync_devices.map((d: DeviceRecord) => d.deviceId)).toEqual(["dev-a"]);
  });
});
