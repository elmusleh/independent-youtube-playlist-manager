/**
 * Helpers for presenting, classifying, and removing synced device records.
 */

import type { DeviceRecord } from "./adapters/devices.js";

export const STALE_DEVICE_DAYS = 30;
const STALE_DEVICE_MS = STALE_DEVICE_DAYS * 24 * 60 * 60 * 1000;

export interface ParsedDeviceInfo {
  deviceId: string;
  shortId: string;
  label: string;
  browser: string;
  os: string;
  kind: "mobile" | "desktop";
  lastSeen: number | null;
  isCurrent: boolean;
  isStale: boolean;
}

export function detectBrowserName(userAgent: string): string {
  const ua = userAgent || "";
  if (/EdgA?\/|EdgiOS\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/Vivaldi\//i.test(ua)) return "Vivaldi";
  if (/Brave/i.test(ua)) return "Brave";
  if (/Firefox\/|FxiOS\//i.test(ua)) return "Firefox";
  if (/Chrome\/|CriOS\//i.test(ua)) return "Chrome";
  if (/Safari\//i.test(ua) && !/Chrome\/|Chromium\//i.test(ua)) return "Safari";
  return "Browser";
}

export function detectOsInfo(
  userAgent: string,
  platform: string
): { os: string; kind: "mobile" | "desktop" } {
  const ua = userAgent || "";
  const plat = platform || "";
  if (/Android/i.test(ua) || /Android/i.test(plat)) return { os: "Android", kind: "mobile" };
  if (/iPhone|iPad|iPod/i.test(ua) || /iPhone|iPad|iPod/i.test(plat)) {
    return { os: /iPad/i.test(ua) ? "iPadOS" : "iOS", kind: "mobile" };
  }
  if (/CrOS/i.test(ua)) return { os: "ChromeOS", kind: "desktop" };
  if (/Windows|Win32|Win64/i.test(ua) || /Win/i.test(plat)) {
    return { os: "Windows", kind: "desktop" };
  }
  if (/Macintosh|Mac OS X|MacIntel/i.test(ua) || /Mac/i.test(plat)) {
    return { os: "macOS", kind: "desktop" };
  }
  if (/Linux|X11/i.test(ua) || /Linux/i.test(plat)) return { os: "Linux", kind: "desktop" };
  return {
    os: plat && plat !== "unknown" ? plat : "Unknown OS",
    kind: /Mobile/i.test(ua) ? "mobile" : "desktop",
  };
}

export function formatDeviceLabel(record: Pick<DeviceRecord, "name" | "userAgent" | "platform">): {
  label: string;
  browser: string;
  os: string;
  kind: "mobile" | "desktop";
} {
  const browser = detectBrowserName(record.userAgent || "");
  const { os, kind } = detectOsInfo(record.userAgent || "", record.platform || "");
  const custom = typeof record.name === "string" ? record.name.trim() : "";
  return {
    label: custom || `${browser} on ${os}`,
    browser,
    os,
    kind,
  };
}

export function buildConnectedDeviceList(
  storedDevices: DeviceRecord[],
  localDeviceId: string | null,
  lastSyncedAt: number | null,
  now = Date.now()
): ParsedDeviceInfo[] {
  const byId = new Map<string, DeviceRecord>();
  for (const d of storedDevices) {
    if (!d || typeof d.deviceId !== "string" || !d.deviceId) continue;
    const prev = byId.get(d.deviceId);
    if (!prev || (d.lastSeen || 0) > (prev.lastSeen || 0)) {
      byId.set(d.deviceId, d);
    }
  }

  if (localDeviceId && lastSyncedAt && !byId.has(localDeviceId)) {
    byId.set(localDeviceId, {
      deviceId: localDeviceId,
      platform: (globalThis as any).navigator?.platform ?? "unknown",
      userAgent: (globalThis as any).navigator?.userAgent ?? "",
      lastSeen: lastSyncedAt,
    });
  }

  const list: ParsedDeviceInfo[] = [];
  for (const record of byId.values()) {
    const isCurrent = !!localDeviceId && record.deviceId === localDeviceId;
    const lastSeen =
      Number.isFinite(record.lastSeen) && record.lastSeen > 0 ? record.lastSeen : null;
    const { label, browser, os, kind } = formatDeviceLabel(record);
    const isStale = !isCurrent && lastSeen !== null && now - lastSeen >= STALE_DEVICE_MS;
    list.push({
      deviceId: record.deviceId,
      shortId: record.deviceId.slice(0, 8),
      label,
      browser,
      os,
      kind,
      lastSeen,
      isCurrent,
      isStale,
    });
  }

  return list.sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    const seenDiff = (b.lastSeen ?? 0) - (a.lastSeen ?? 0);
    if (seenDiff !== 0) return seenDiff;
    return a.deviceId.localeCompare(b.deviceId);
  });
}

/**
 * Remove a remote/inactive device from local `yph_sync_devices` storage while intentionally
 * keeping its sync shadow intact so the next sync emits a `deleted: true` tombstone to the relay.
 */
export async function removeSyncedDeviceLocally(
  deviceId: string,
  localDeviceId: string | null
): Promise<DeviceRecord[]> {
  if (!deviceId || (localDeviceId && deviceId === localDeviceId)) {
    throw new Error("Cannot remove the current device from here. Use Remove sync key instead.");
  }
  const b = (globalThis as any).browser || (globalThis as any).chrome;
  if (!b?.storage?.local) return [];
  const stored = await b.storage.local.get("yph_sync_devices");
  const current: DeviceRecord[] = Array.isArray(stored?.yph_sync_devices)
    ? stored.yph_sync_devices
    : [];
  const remaining = current.filter((d) => d?.deviceId !== deviceId);
  await b.storage.local.set({ yph_sync_devices: remaining });
  return remaining;
}
