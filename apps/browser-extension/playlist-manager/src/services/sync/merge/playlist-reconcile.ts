/**
 * Content-based reconciliation for unsynced local playlists during sync.
 *
 * When a user imports playlists from a backup file (or creates them before linking a Sync Key)
 * and then joins an existing sync space, those local playlists have freshly generated UUIDs
 * and no sync shadow yet. Without reconciliation, matching purely by `id` duplicates every
 * playlist and pushes the new UUID copies back to the relay.
 *
 * Reconciliation only considers local playlists that have NO shadow yet, matching them against
 * incoming remote playlists that have NO local `id` match:
 *   1. Exact match (same normalized title + identical unique video set) -> adopt remote `id`,
 *      drop local duplicate `id` (zero relay push).
 *   2. Same title + >= 50% video overlap -> adopt remote `id`; if local is a subset of remote,
 *      keep remote as-is; otherwise merge local additions into the canonical remote `id`.
 */

import {
  isVideoSubset,
  normalizePlaylistTitle,
  uniqueVideoSet,
  videoOverlapRatio,
  videoSetsEqual,
} from "../../playlist-dedup";
import { mergeVideoArrays } from "./playlist-videos";
import type { Playlist } from "./playlists";

const OVERLAP_RECONCILE_THRESHOLD = 0.5;

export interface ReconcileResult {
  droppedLocalIds: Set<string>;
  relinkedIds: Map<string, string>;
  mergedOverrides: Map<string, Playlist>;
  reconciledCount: number;
}

export function reconcileUnsyncedLocalPlaylists(
  local: Playlist[],
  remotePlaylists: Playlist[],
  syncedLocalIds: Set<string>
): ReconcileResult {
  const droppedLocalIds = new Set<string>();
  const relinkedIds = new Map<string, string>();
  const mergedOverrides = new Map<string, Playlist>();

  if (local.length === 0 || remotePlaylists.length === 0) {
    return { droppedLocalIds, relinkedIds, mergedOverrides, reconciledCount: 0 };
  }

  const localIds = new Set(local.map((p) => p.id));
  const remoteIds = new Set(remotePlaylists.map((p) => p.id));

  const unsyncedLocals = local.filter((p) => !syncedLocalIds.has(p.id) && !remoteIds.has(p.id));
  const unmatchedRemotes = remotePlaylists.filter((r) => !localIds.has(r.id));

  if (unsyncedLocals.length === 0 || unmatchedRemotes.length === 0) {
    return { droppedLocalIds, relinkedIds, mergedOverrides, reconciledCount: 0 };
  }

  const localMeta = unsyncedLocals.map((playlist) => ({
    playlist,
    normTitle: normalizePlaylistTitle(playlist.title),
    videoSet: uniqueVideoSet(playlist.videos),
  }));
  const remoteMeta = unmatchedRemotes.map((playlist) => ({
    playlist,
    normTitle: normalizePlaylistTitle(playlist.title),
    videoSet: uniqueVideoSet(playlist.videos),
  }));

  const claimedLocalIds = new Set<string>();
  const matchedRemoteIds = new Set<string>();

  // Pass 1: exact matches (same normalized title + identical unique video set)
  for (const r of remoteMeta) {
    const exact = localMeta.find(
      (l) =>
        !claimedLocalIds.has(l.playlist.id) &&
        l.normTitle === r.normTitle &&
        videoSetsEqual(l.videoSet, r.videoSet)
    );
    if (!exact) continue;
    claimedLocalIds.add(exact.playlist.id);
    matchedRemoteIds.add(r.playlist.id);
    droppedLocalIds.add(exact.playlist.id);
    relinkedIds.set(exact.playlist.id, r.playlist.id);
  }

  // Pass 2: same normalized title + overlapping non-empty video set (>= 50% of smaller set)
  for (const r of remoteMeta) {
    if (matchedRemoteIds.has(r.playlist.id) || r.videoSet.size === 0) continue;
    let best: (typeof localMeta)[number] | null = null;
    let bestScore = 0;
    for (const l of localMeta) {
      if (claimedLocalIds.has(l.playlist.id)) continue;
      if (l.normTitle !== r.normTitle || l.videoSet.size === 0) continue;
      const ratio = videoOverlapRatio(l.videoSet, r.videoSet);
      if (ratio >= OVERLAP_RECONCILE_THRESHOLD && ratio > bestScore) {
        bestScore = ratio;
        best = l;
      }
    }
    if (!best) continue;
    claimedLocalIds.add(best.playlist.id);
    matchedRemoteIds.add(r.playlist.id);
    droppedLocalIds.add(best.playlist.id);
    relinkedIds.set(best.playlist.id, r.playlist.id);

    if (!isVideoSubset(best.videoSet, r.videoSet)) {
      const mergedVideos = mergeVideoArrays(
        best.playlist.videos || [],
        r.playlist.videos || [],
        [],
        true
      );
      const nextRevision =
        Math.max(Number(best.playlist.revision) || 0, Number(r.playlist.revision) || 0) + 1;
      mergedOverrides.set(r.playlist.id, {
        ...r.playlist,
        videos: mergedVideos,
        revision: nextRevision,
        updatedAt:
          typeof r.playlist.updatedAt === "string"
            ? new Date().toISOString()
            : Math.max(Date.now(), Number(r.playlist.updatedAt) || 0),
      });
    }
  }

  return {
    droppedLocalIds,
    relinkedIds,
    mergedOverrides,
    reconciledCount: droppedLocalIds.size,
  };
}
