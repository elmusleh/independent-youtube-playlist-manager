import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { applyRemoteDevices, collectDirtyDevices, type DeviceRecord } from "./devices";
import { computeRecordId, deriveKeys } from "../keys";
import { encryptRecord, RECORD_VERSION } from "../record-codec";
import { clearAllShadows, getShadow, setShadow } from "../shadow-store";

const SYNC_KEY = "ABCDEFGHIJKLMNOPQRST";
const BASE_DEVICE: DeviceRecord = {
  deviceId: "retired-device",
  platform: "test",
  userAgent: "test-agent",
  lastSeen: 100,
};

describe("device adapter tombstones", () => {
  beforeEach(async () => clearAllShadows());
  afterEach(async () => clearAllShadows());

  it("removes a remotely deleted device only after persisting the updated list", async () => {
    await setShadow("devices", BASE_DEVICE.deviceId, BASE_DEVICE, 100, "local");
    const rid = await computeRecordId(SYNC_KEY, "devices", BASE_DEVICE.deviceId);
    const encrypted = await encryptRecord(
      {
        v: RECORD_VERSION,
        collection: "devices",
        id: rid,
        hlc: 200,
        deleted: true,
        data: BASE_DEVICE,
      },
      await deriveKeys(SYNC_KEY)
    );
    let saved: DeviceRecord[] = [BASE_DEVICE];
    const result = await applyRemoteDevices(
      {
        syncKey: SYNC_KEY,
        localDeviceId: "local-device",
        platform: "test",
        librarySnapshot: async () => ({ devices: saved }),
        saveDevices: async (devices) => {
          saved = devices;
        },
      },
      [{ rid, payload: JSON.stringify(encrypted), deleted: true, version: 200 }]
    );

    expect(result.failed).toEqual([]);
    expect(saved).toEqual([]);
    expect(await getShadow("devices", BASE_DEVICE.deviceId)).toBeNull();
  });

  it("emits a deletion tombstone for a locally removed stale device and propagates it to another device", async () => {
    const localDev: DeviceRecord = {
      deviceId: "local-device",
      platform: "Linux",
      userAgent: "Chrome/131",
      lastSeen: Math.floor(Date.now() / 3_600_000) * 3_600_000,
    };
    await setShadow("devices", localDev.deviceId, localDev, 100, "local-device");
    await setShadow("devices", BASE_DEVICE.deviceId, BASE_DEVICE, 100, "local-device");

    // Stale device was removed from yph_sync_devices locally; shadow remains so tombstone is emitted
    const dirty = await collectDirtyDevices({
      syncKey: SYNC_KEY,
      localDeviceId: "local-device",
      platform: "Linux",
      librarySnapshot: async () => ({ devices: [localDev] }),
      saveDevices: async () => {},
    });

    const tombstone = dirty.find((d) => d.recordId === BASE_DEVICE.deviceId);
    expect(tombstone).toBeDefined();
    expect(tombstone?.deleted).toBe(true);
    expect(tombstone?.record.deleted).toBe(true);
    expect(dirty.some((d) => d.recordId === "local-device" && d.deleted)).toBe(false);

    // Another active device (phone) applies the tombstone and drops the retired device
    await clearAllShadows();
    const phoneDev: DeviceRecord = {
      deviceId: "phone-device",
      platform: "Android",
      userAgent: "Firefox/142",
      lastSeen: 150,
    };
    await setShadow("devices", BASE_DEVICE.deviceId, BASE_DEVICE, 100, "phone-device");
    let phoneDevices: DeviceRecord[] = [phoneDev, BASE_DEVICE];
    const applied = await applyRemoteDevices(
      {
        syncKey: SYNC_KEY,
        localDeviceId: "phone-device",
        platform: "Android",
        librarySnapshot: async () => ({ devices: phoneDevices }),
        saveDevices: async (devices) => {
          phoneDevices = devices;
        },
      },
      [
        {
          rid: tombstone!.record.rid,
          payload: tombstone!.record.payload,
          deleted: true,
          version: tombstone!.record.version,
        },
      ]
    );

    expect(applied.failed).toEqual([]);
    expect(phoneDevices.map((d) => d.deviceId)).toEqual(["phone-device"]);
    expect(await getShadow("devices", BASE_DEVICE.deviceId)).toBeNull();
  });
});
