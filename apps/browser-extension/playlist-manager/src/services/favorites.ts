import type { Settings } from "../types/model";

/** A favorite playlist resolved to the shape the sidebar and Favorites page need. */
export interface FavoritePlaylistInfo {
  id: string;
  title: string;
  videoCount: number;
  isLocal: boolean;
  thumbnailUrl?: string;
  timestamp?: number;
}

/** Number of pinned favorites shown directly in the sidebar before the overflow link. */
export const MAX_VISIBLE_FAVORITES = 6;

/** Coerce arbitrary stored data into a de-duplicated list of playlist ids. */
export function sanitizeFavoriteIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string" || entry.length === 0) continue;
    if (seen.has(entry)) continue;
    seen.add(entry);
    out.push(entry);
  }
  return out;
}

export function isFavorite(ids: unknown, id: string): boolean {
  return Array.isArray(ids) && ids.includes(id);
}

/** Add or remove `id`; returns a new list. New entries are pinned at the end. */
export function toggleFavorite(ids: unknown, id: string): string[] {
  const list = sanitizeFavoriteIds(ids);
  if (list.includes(id)) return list.filter((x) => x !== id);
  return [...list, id];
}

/** Move an item one step up (-1) or down (+1). Returns a new list. */
export function moveFavorite(ids: unknown, index: number, direction: -1 | 1): string[] {
  const list = sanitizeFavoriteIds(ids);
  const target = index + direction;
  if (index < 0 || index >= list.length || target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

export async function getFavoriteIds(): Promise<string[]> {
  const settings: Settings = await window.getSettings();
  return sanitizeFavoriteIds(settings.favoritePlaylistIds);
}

/** Persist the ordered list and notify the rest of the app. */
export async function persistFavoriteIds(ids: unknown): Promise<void> {
  const list = sanitizeFavoriteIds(ids);
  await window.storeObject("favoritePlaylistIds", list);
  window.invalidateCacheAndNotify();
}

/** Remove any deleted playlist ids from the favorites list without mutating input. */
export function removeDeletedFavorites(
  ids: unknown,
  deletedIds: Iterable<string>,
  options: { clearAllLocal?: boolean } = {}
): string[] {
  const drop = new Set(deletedIds);
  const { clearAllLocal = false } = options;
  return sanitizeFavoriteIds(ids).filter((id) => {
    if (drop.has(id)) return false;
    if (clearAllLocal && id.startsWith("local-")) return false;
    return true;
  });
}

/**
 * Prune deleted playlist ids from `favoritePlaylistIds` (and `watchLaterPlaylistId`
 * if matched) so deleted playlists never remain pinned in the sidebar.
 */
export async function pruneDeletedFavorites(
  deletedIds: Iterable<string>,
  options: { clearAllLocal?: boolean } = {}
): Promise<void> {
  if (typeof window === "undefined" || typeof window.getSettings !== "function") return;
  try {
    const drop = new Set(deletedIds);
    const { clearAllLocal = false } = options;
    if (drop.size === 0 && !clearAllLocal) return;

    const settings: Settings = await window.getSettings();
    const current = sanitizeFavoriteIds(settings.favoritePlaylistIds);
    const next = removeDeletedFavorites(current, drop, { clearAllLocal });
    let changed = false;

    if (next.length !== current.length) {
      await window.storeObject("favoritePlaylistIds", next);
      changed = true;
    }

    const wl = settings.watchLaterPlaylistId;
    if (wl && (drop.has(wl) || (clearAllLocal && wl.startsWith("local-")))) {
      await window.storeObject("watchLaterPlaylistId", null);
      changed = true;
    }

    if (changed && typeof window.invalidateCacheAndNotify === "function") {
      window.invalidateCacheAndNotify();
    }
  } catch {
    // Best-effort cleanup; never block playlist deletion if settings write fails.
  }
}

/**
 * Resolve favorite ids to display info, dropping any that no longer resolve
 * (deleted playlists, or YouTube playlists locked behind sign-out). Local-first
 * and cached-first via `getPlaylist`, so this never triggers a network storm.
 * Orphaned `local-*` ids are pruned from stored settings in the background.
 */
export async function resolveFavoritePlaylists(ids: unknown): Promise<FavoritePlaylistInfo[]> {
  const list = sanitizeFavoriteIds(ids);
  const result: FavoritePlaylistInfo[] = [];
  const orphanedLocalIds: string[] = [];

  for (const id of list) {
    try {
      const playlist = await window.getPlaylist(id);
      if (!playlist) {
        if (id.startsWith("local-")) orphanedLocalIds.push(id);
        continue;
      }
      const firstVideoId = playlist.videos?.[0];
      result.push({
        id: playlist.id,
        title: playlist.title || "Untitled Playlist",
        videoCount: playlist.videos?.length ?? 0,
        isLocal: !!playlist.isLocal || id.startsWith("local-"),
        timestamp: playlist.timestamp,
        thumbnailUrl: firstVideoId
          ? (window.videoService?.getVideoThumbnailUrl?.(firstVideoId) ?? undefined)
          : undefined,
      });
    } catch {
      // A favorite that fails to resolve is simply not shown.
    }
  }

  if (orphanedLocalIds.length > 0) {
    void pruneDeletedFavorites(orphanedLocalIds);
  }
  return result;
}
