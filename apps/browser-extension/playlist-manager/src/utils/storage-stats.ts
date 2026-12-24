import { dbGetAllMetadata } from "../services/db-service.js";

export interface CacheStorageStats {
  count: number;
  bytes: number;
}

/** Estimate total entry count and serialized UTF-8 byte size of the IndexedDB metadata cache. */
export async function getMetadataCacheStorageStats(): Promise<CacheStorageStats> {
  try {
    const all = await dbGetAllMetadata();
    const entries = Object.values(all);
    const encoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
    let bytes = 0;
    for (const entry of entries) {
      const json = JSON.stringify(entry);
      bytes += encoder ? encoder.encode(json).length : json.length;
    }
    return { count: entries.length, bytes };
  } catch {
    return { count: 0, bytes: 0 };
  }
}
