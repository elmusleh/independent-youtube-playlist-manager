export interface WatchHistoryEntry {
  title?: string;
  channel?: string;
  timestamp?: number;
  t?: number;
  duration?: number;
  dur?: number;
  isCompleted?: boolean;
  lastWatchedAt?: number;
}

export interface WatchProgressInfo {
  percent: number;
  isCompleted: boolean;
  watchedSeconds: number;
  durationSeconds: number;
  label: string;
  playtimeLabel: string;
  compactPlaytime: string;
  tooltip: string;
}

export interface PlaylistWatchProgressInfo {
  totalVideos: number;
  completedVideos: number;
  startedVideos: number;
  percent: number;
  isCompleted: boolean;
  watchedSeconds: number;
  totalDurationSeconds: number;
  hasFullDuration: boolean;
  label: string;
  summaryLabel: string;
  playtimeLabel: string;
  tooltip: string;
}

const HISTORY_STORAGE_KEY = "local_yt_history";

/** Format seconds into `m:ss` or `h:mm:ss` for playtime display. */
export function formatWatchTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Derive display-ready watched status, percentage, and playtime from a `local_yt_history` entry.
 * Returns `null` when the video has no meaningful watch progress.
 */
export function computeWatchProgress(
  entry: WatchHistoryEntry | undefined | null,
  fallbackDurationSeconds?: number,
  completionThreshold = 99
): WatchProgressInfo | null {
  if (!entry || typeof entry !== "object") return null;

  const watchedSeconds = Math.max(0, Number(entry.timestamp ?? entry.t) || 0);
  const durationSeconds = Math.max(
    0,
    Number(entry.duration ?? entry.dur) || Number(fallbackDurationSeconds) || 0
  );
  const compactPlaytime = watchedSeconds > 0 ? formatWatchTime(watchedSeconds) : "";
  const playtimeLabel =
    watchedSeconds > 0 && durationSeconds > 0
      ? `${formatWatchTime(Math.min(watchedSeconds, durationSeconds))} / ${formatWatchTime(durationSeconds)}`
      : compactPlaytime;

  if (entry.isCompleted) {
    const totalLabel = durationSeconds > 0 ? formatWatchTime(durationSeconds) : compactPlaytime;
    return {
      percent: 100,
      isCompleted: true,
      watchedSeconds,
      durationSeconds,
      label: "Watched",
      playtimeLabel: totalLabel,
      compactPlaytime: totalLabel,
      tooltip: totalLabel ? `Watched completely (${totalLabel})` : "Watched completely",
    };
  }

  if (durationSeconds > 0 && watchedSeconds > 0) {
    const rawPct = Math.round((watchedSeconds / durationSeconds) * 100);
    const percent = Math.min(100, Math.max(1, rawPct));
    if (percent >= completionThreshold) {
      const totalLabel = formatWatchTime(durationSeconds);
      return {
        percent: 100,
        isCompleted: true,
        watchedSeconds,
        durationSeconds,
        label: "Watched",
        playtimeLabel: totalLabel,
        compactPlaytime: totalLabel,
        tooltip: `Watched completely (${totalLabel})`,
      };
    }
    const label = `Watched ${percent}%`;
    return {
      percent,
      isCompleted: false,
      watchedSeconds,
      durationSeconds,
      label,
      playtimeLabel,
      compactPlaytime,
      tooltip: `${label} (${playtimeLabel})`,
    };
  }

  if (watchedSeconds > 0) {
    return {
      percent: 0,
      isCompleted: false,
      watchedSeconds,
      durationSeconds: 0,
      label: "In progress",
      playtimeLabel: compactPlaytime,
      compactPlaytime,
      tooltip: `In progress (${compactPlaytime})`,
    };
  }

  return null;
}

/**
 * Aggregate watch completion, percentage, and playtime across all videos in a playlist.
 * Returns `null` when no video in the playlist has watch history yet.
 */
export function computePlaylistWatchProgress(
  videoIds: string[],
  historyMap: Record<string, WatchHistoryEntry>,
  durationByVideoId?: Record<string, number>,
  completionThreshold = 99
): PlaylistWatchProgressInfo | null {
  const totalVideos = Array.isArray(videoIds) ? videoIds.length : 0;
  if (totalVideos === 0 || !historyMap) return null;

  let completedVideos = 0;
  let startedVideos = 0;
  let watchedSeconds = 0;
  let totalDurationSeconds = 0;
  let videosWithDuration = 0;
  let percentSum = 0;

  for (const videoId of videoIds) {
    const entry = historyMap[videoId];
    const fallbackDur = durationByVideoId?.[videoId];
    const knownDur = Math.max(0, Number(entry?.duration ?? entry?.dur) || Number(fallbackDur) || 0);
    if (knownDur > 0) {
      totalDurationSeconds += knownDur;
      videosWithDuration += 1;
    }

    const info = computeWatchProgress(entry, fallbackDur, completionThreshold);
    if (!info) continue;

    startedVideos += 1;
    if (info.isCompleted) {
      completedVideos += 1;
      watchedSeconds += knownDur > 0 ? knownDur : info.watchedSeconds;
    } else {
      watchedSeconds +=
        knownDur > 0 ? Math.min(knownDur, info.watchedSeconds) : info.watchedSeconds;
    }
    percentSum += info.percent;
  }

  if (startedVideos === 0) return null;

  const isCompleted = completedVideos === totalVideos;
  const hasFullDuration = videosWithDuration === totalVideos && totalDurationSeconds > 0;
  let percent: number;
  if (isCompleted) {
    percent = 100;
  } else if (hasFullDuration) {
    percent = Math.min(99, Math.max(1, Math.round((watchedSeconds / totalDurationSeconds) * 100)));
  } else {
    percent = Math.min(99, Math.max(1, Math.round(percentSum / totalVideos)));
  }

  let playtimeLabel = "";
  if (hasFullDuration) {
    playtimeLabel = `${formatWatchTime(Math.min(watchedSeconds, totalDurationSeconds))} / ${formatWatchTime(totalDurationSeconds)}`;
  } else if (watchedSeconds > 0) {
    playtimeLabel = `${formatWatchTime(watchedSeconds)} watched`;
  }

  const label = isCompleted ? "Completed" : `${completedVideos}/${totalVideos} · ${percent}%`;
  const summaryLabel = isCompleted
    ? `Completed (${completedVideos}/${totalVideos})`
    : `${completedVideos}/${totalVideos} watched · ${percent}%`;
  const tooltip = playtimeLabel ? `${summaryLabel} (${playtimeLabel})` : summaryLabel;

  return {
    totalVideos,
    completedVideos,
    startedVideos,
    percent,
    isCompleted,
    watchedSeconds,
    totalDurationSeconds,
    hasFullDuration,
    label,
    summaryLabel,
    playtimeLabel,
    tooltip,
  };
}

export async function loadWatchHistoryMap(): Promise<Record<string, WatchHistoryEntry>> {
  try {
    const api = (window as any).browser || (window as any).chrome;
    if (!api?.storage?.local) return {};
    const stored = await api.storage.local.get(HISTORY_STORAGE_KEY);
    const raw = stored?.[HISTORY_STORAGE_KEY];
    return raw && typeof raw === "object" ? (raw as Record<string, WatchHistoryEntry>) : {};
  } catch {
    return {};
  }
}

export function subscribeWatchHistory(
  onUpdate: (history: Record<string, WatchHistoryEntry>) => void
): () => void {
  const api = (window as any).browser || (window as any).chrome;
  if (!api?.storage?.onChanged) return () => {};
  const listener = (changes: Record<string, { newValue?: unknown }>, area: string) => {
    if (area !== "local" || !(HISTORY_STORAGE_KEY in changes)) return;
    const next = changes[HISTORY_STORAGE_KEY]?.newValue;
    onUpdate(next && typeof next === "object" ? (next as Record<string, WatchHistoryEntry>) : {});
  };
  api.storage.onChanged.addListener(listener);
  return () => api.storage.onChanged.removeListener(listener);
}
