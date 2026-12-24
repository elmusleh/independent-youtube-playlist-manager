import type { Video } from "../types/model";
import { dbGetMetadataBatch } from "../services/db-service.js";
import { hasCompleteMetadata } from "./metadata-completeness";

/**
 * Refresh any videos in the open Playlist Editor that are currently missing
 * titles/durations by reading freshly enriched entries from IndexedDB.
 */
export async function refreshMissingVideosFromCache(
  currentVideos: Video[],
  apply: (updated: Video[]) => void
): Promise<number> {
  const missingIds = currentVideos.filter((v) => !hasCompleteMetadata(v)).map((v) => v.videoId);
  if (missingIds.length === 0) return 0;

  const cached = await dbGetMetadataBatch(missingIds);
  let patched = 0;
  const next = currentVideos.map((v) => {
    const m = cached[v.videoId];
    if (!m || (!m.title && !m.channel && !m.durationISO && !m.durationSeconds)) return v;
    if (v.title === m.title && v.channel === m.channel && v.durationISO === m.durationISO) return v;
    patched += 1;
    return {
      ...v,
      title: m.title || v.title,
      channel: m.channel || v.channel,
      duration: m.durationISO || v.duration,
      durationISO: m.durationISO || v.durationISO,
      durationSeconds: m.durationSeconds || v.durationSeconds,
      viewCount: m.viewCount ?? v.viewCount,
      publishedAt: m.publishedAt || v.publishedAt,
      isPrivate: m.isPrivate ?? v.isPrivate,
      isDeleted: m.isDeleted ?? v.isDeleted,
      isBroken: m.isBroken ?? v.isBroken,
      isLive: m.isLive ?? v.isLive,
      isEnriching: false,
    };
  });

  if (patched > 0) apply(next);
  return patched;
}
