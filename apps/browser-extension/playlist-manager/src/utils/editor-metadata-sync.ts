import type { NormalizedVideoMeta, Video } from "../types/model";
import { dbGetMetadataBatch } from "../services/db-service.js";
import { hasChannel, hasCompleteMetadata, hasDuration, hasTitle } from "./metadata-completeness";

/**
 * Hydrate an editor Video row from an IndexedDB metadata entry, preserving
 * unavailable/restricted diagnostics without dropping placeholder handling.
 */
export function hydrateVideoFromCache(
  id: string,
  cached: NormalizedVideoMeta | undefined,
  rowId: number,
  urlPrefix: string,
  thumbnailUrl: string
): Video {
  if (
    cached &&
    (cached.title ||
      cached.channel ||
      cached.durationISO ||
      cached.durationSeconds ||
      cached.isPrivate ||
      cached.isDeleted ||
      cached.isBroken ||
      cached.isUnavailable)
  ) {
    return {
      id: rowId,
      videoId: id,
      url: urlPrefix + id,
      title:
        cached.title ||
        (cached.isPrivate
          ? "Private video"
          : cached.isDeleted
            ? "Deleted video"
            : cached.isUnavailable
              ? "[Unavailable Video]"
              : ""),
      channel:
        cached.channel ||
        (cached.isPrivate
          ? "Private channel"
          : cached.isDeleted
            ? "Deleted channel"
            : cached.isUnavailable
              ? "[Unavailable]"
              : ""),
      duration: cached.durationISO,
      durationISO: cached.durationISO,
      durationSeconds: cached.durationSeconds || window.isoToSecs(cached.durationISO),
      viewCount: cached.viewCount,
      publishedAt: cached.publishedAt,
      isPrivate: cached.isPrivate,
      isDeleted: cached.isDeleted,
      isBroken: cached.isBroken,
      isLive: cached.isLive,
      isUnavailable: cached.isUnavailable,
      unavailableReason: cached.unavailableReason,
      statusDetail: cached.statusDetail,
      thumbnailUrl,
    };
  }
  return {
    id: rowId,
    videoId: id,
    url: urlPrefix + id,
    title: "",
    channel: "",
    thumbnailUrl,
  };
}

/**
 * Build a metadata batch for IndexedDB persistence during playlist save.
 * Deliberately skips transient in-memory "[Unavailable Video]" placeholders so
 * temporary fetch/rate-limit failures never permanently poison IndexedDB.
 */
export function buildSaveMetadataBatch(videos: Video[]): Record<string, any> {
  const metaBatch: Record<string, any> = {};
  for (const v of videos) {
    if (!v || !v.videoId) continue;
    if (v.isUnavailable && !hasTitle(v) && !hasChannel(v)) continue;
    if (
      hasTitle(v) ||
      hasChannel(v) ||
      v.durationISO ||
      v.durationSeconds ||
      v.isPrivate ||
      v.isDeleted ||
      v.isBroken
    ) {
      metaBatch[v.videoId] = {
        videoId: v.videoId,
        title: hasTitle(v) ? v.title : "",
        channel: hasChannel(v) ? v.channel : "",
        durationISO: v.durationISO || v.duration,
        durationSeconds: v.durationSeconds,
        viewCount: v.viewCount,
        publishedAt: v.publishedAt,
        isPrivate: v.isPrivate,
        isDeleted: v.isDeleted,
        isBroken: v.isBroken,
        isLive: v.isLive,
        unavailableReason: v.unavailableReason,
        statusDetail: v.statusDetail,
      };
    }
  }
  return metaBatch;
}

/** Videos that need a forced refetch when the user runs Clean -> Refetch from Source. */
export function findVideosNeedingRefetch(videos: Video[]): Video[] {
  return videos.filter(
    (v) =>
      !hasTitle(v) ||
      !hasChannel(v) ||
      !hasDuration(v) ||
      v.isUnavailable === true ||
      v.isBroken === true
  );
}

/**
 * Refresh any videos in the open Playlist Editor that are currently missing
 * titles/durations (or showing unavailable placeholders) by reading freshly
 * enriched or watch-healed entries from IndexedDB.
 */
export async function refreshMissingVideosFromCache(
  currentVideos: Video[],
  apply: (updated: Video[]) => void
): Promise<number> {
  const missingIds = currentVideos
    .filter((v) => !hasCompleteMetadata(v) || !hasTitle(v) || !hasChannel(v) || v.isUnavailable)
    .map((v) => v.videoId);
  if (missingIds.length === 0) return 0;

  const cached = await dbGetMetadataBatch(missingIds);
  let patched = 0;
  const next = currentVideos.map((v) => {
    const m = cached[v.videoId];
    if (!m || (!m.title && !m.channel && !m.durationISO && !m.durationSeconds)) return v;
    if (
      v.title === m.title &&
      v.channel === m.channel &&
      v.durationISO === m.durationISO &&
      v.unavailableReason === m.unavailableReason
    ) {
      return v;
    }
    patched += 1;
    return {
      ...v,
      title: m.title || (hasTitle(v) ? v.title : ""),
      channel: m.channel || (hasChannel(v) ? v.channel : ""),
      duration: m.durationISO || v.duration,
      durationISO: m.durationISO || v.durationISO,
      durationSeconds: m.durationSeconds || v.durationSeconds,
      viewCount: m.viewCount ?? v.viewCount,
      publishedAt: m.publishedAt || v.publishedAt,
      isPrivate: m.isPrivate ?? v.isPrivate,
      isDeleted: m.isDeleted ?? v.isDeleted,
      isBroken: m.isBroken ?? v.isBroken,
      isLive: m.isLive ?? v.isLive,
      isUnavailable: m.isUnavailable ?? false,
      unavailableReason: m.unavailableReason,
      statusDetail: m.statusDetail,
      isEnriching: false,
    };
  });

  if (patched > 0) apply(next);
  return patched;
}

export function formatVideoDuration(duration: string | number | undefined): string {
  if (!duration) return "";
  if (duration === "LIVE") return "LIVE";
  let seconds = 0;
  if (typeof duration === "string" && duration.startsWith("PT")) {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (match) {
      seconds =
        parseInt(match[1] || "0", 10) * 3600 +
        parseInt(match[2] || "0", 10) * 60 +
        parseInt(match[3] || "0", 10);
    }
  } else if (typeof duration === "number") {
    seconds = duration;
  }
  if (!seconds) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

export function formatVideoViews(views: number | undefined): string {
  if (views === undefined || views === null) return "";
  if (views >= 1000000000) return (views / 1000000000).toFixed(1) + "B views";
  if (views >= 1000000) return (views / 1000000).toFixed(1) + "M views";
  if (views >= 1000) return (views / 1000).toFixed(1) + "K views";
  return views + " views";
}

export function formatVideoDate(dateStr: string | undefined): string {
  if (!dateStr) return "";
  try {
    const diffDays = Math.ceil(Math.abs(Date.now() - new Date(dateStr).getTime()) / 86400000);
    if (diffDays < 30) return `${diffDays} days ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  } catch {
    return "";
  }
}
