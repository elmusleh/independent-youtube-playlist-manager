export const MAX_WATCH_VIDEOS_PER_TAB = 50;
export const MAX_AUTO_OPEN_TABS = 10;

const VALID_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

export interface PlayAllPlanOptions {
  videoIds: string[];
  playlistId?: string;
  youtubeServiceURL?: string;
  chunkEnabled?: boolean;
  chunkSize?: number;
}

export interface PlayAllPlan {
  urls: string[];
  totalValidVideos: number;
  queuedVideos: number;
  truncatedVideos: number;
  effectiveChunkSize: number;
}

/** Clamp a configured watch_videos chunk size into YouTube's safe 1..50 window. */
export function clampWatchVideosChunkSize(chunkSize?: number): number {
  const parsed = Number(chunkSize);
  if (!Number.isFinite(parsed) || parsed < 1) return MAX_WATCH_VIDEOS_PER_TAB;
  return Math.max(1, Math.min(MAX_WATCH_VIDEOS_PER_TAB, Math.floor(parsed)));
}

/**
 * Build safe YouTube playback URL(s) for "Play All" and "Play from here".
 *
 * YouTube's `/watch_videos?video_ids=...` endpoint only queues up to 50 videos
 * and Google rejects very long GET URLs (e.g. >650 IDs) with HTTP 400.
 */
export function buildPlayAllPlan(options: PlayAllPlanOptions): PlayAllPlan {
  const {
    videoIds,
    playlistId,
    youtubeServiceURL = "https://www.youtube.com",
    chunkEnabled = false,
    chunkSize = MAX_WATCH_VIDEOS_PER_TAB,
  } = options;

  const cleanIds = videoIds.filter((id) => typeof id === "string" && VALID_VIDEO_ID.test(id));
  const effectiveChunkSize = clampWatchVideosChunkSize(chunkSize);

  if (cleanIds.length === 0) {
    return {
      urls: [],
      totalValidVideos: 0,
      queuedVideos: 0,
      truncatedVideos: 0,
      effectiveChunkSize,
    };
  }

  const baseUrl = youtubeServiceURL.replace(/\/$/, "");
  const isNativeRemotePlaylist =
    Boolean(playlistId) && playlistId !== "WL" && !playlistId!.startsWith("local-");

  if (isNativeRemotePlaylist && !chunkEnabled) {
    return {
      urls: [`${baseUrl}/watch?v=${cleanIds[0]}&list=${encodeURIComponent(playlistId!)}`],
      totalValidVideos: cleanIds.length,
      queuedVideos: cleanIds.length,
      truncatedVideos: 0,
      effectiveChunkSize,
    };
  }

  const chunks: string[][] = [];

  if (chunkEnabled) {
    for (
      let i = 0;
      i < cleanIds.length && chunks.length < MAX_AUTO_OPEN_TABS;
      i += effectiveChunkSize
    ) {
      chunks.push(cleanIds.slice(i, i + effectiveChunkSize));
    }
  } else {
    chunks.push(cleanIds.slice(0, MAX_WATCH_VIDEOS_PER_TAB));
  }

  const isLocal = Boolean(playlistId && playlistId.startsWith("local-"));
  const urls = chunks.map((chunk) => {
    const base = `${baseUrl}/watch_videos?video_ids=${chunk.join(",")}`;
    return isLocal ? `${base}#yph_local_list=${encodeURIComponent(playlistId!)}` : base;
  });

  const queuedVideos = chunks.reduce((sum, c) => sum + c.length, 0);
  return {
    urls,
    totalValidVideos: cleanIds.length,
    queuedVideos,
    truncatedVideos: Math.max(0, cleanIds.length - queuedVideos),
    effectiveChunkSize,
  };
}
