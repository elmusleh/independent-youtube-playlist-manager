export interface WatchHistoryEntry {
  title?: string;
  channel?: string;
  timestamp?: number;
  duration?: number;
  isCompleted?: boolean;
  lastWatchedAt?: number;
}

export interface WatchProgressInfo {
  percent: number;
  isCompleted: boolean;
  watchedSeconds: number;
  durationSeconds: number;
  label: string;
}

const HISTORY_STORAGE_KEY = "local_yt_history";

/**
 * Derive display-ready watched status and percentage from a `local_yt_history` entry.
 * Returns `null` when the video has no meaningful watch progress.
 */
export function computeWatchProgress(
  entry: WatchHistoryEntry | undefined | null,
  fallbackDurationSeconds?: number,
  completionThreshold = 99
): WatchProgressInfo | null {
  if (!entry || typeof entry !== "object") return null;

  const watchedSeconds = Math.max(0, Number(entry.timestamp) || 0);
  const durationSeconds = Math.max(
    0,
    Number(entry.duration) || Number(fallbackDurationSeconds) || 0
  );

  if (entry.isCompleted) {
    return {
      percent: 100,
      isCompleted: true,
      watchedSeconds,
      durationSeconds,
      label: "Watched",
    };
  }

  if (durationSeconds > 0 && watchedSeconds > 0) {
    const rawPct = Math.round((watchedSeconds / durationSeconds) * 100);
    const percent = Math.min(100, Math.max(1, rawPct));
    if (percent >= completionThreshold) {
      return {
        percent: 100,
        isCompleted: true,
        watchedSeconds,
        durationSeconds,
        label: "Watched",
      };
    }
    return {
      percent,
      isCompleted: false,
      watchedSeconds,
      durationSeconds,
      label: `Watched ${percent}%`,
    };
  }

  if (watchedSeconds > 0) {
    return {
      percent: 0,
      isCompleted: false,
      watchedSeconds,
      durationSeconds: 0,
      label: "In progress",
    };
  }

  return null;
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
