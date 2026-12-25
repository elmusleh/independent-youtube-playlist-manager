import type { Playlist, PlaylistExport, PlaylistImportSummary } from "../types/model.js";

export interface DuplicatePlaylistGroup {
  key: string;
  title: string;
  videoCount: number;
  keep: Playlist;
  duplicates: Playlist[];
}

export interface PlannedPlaylistImport {
  toCreate: Playlist[];
  toUpdate: Playlist[];
  summary: PlaylistImportSummary;
}

const OVERLAP_MERGE_THRESHOLD = 0.5;

export function normalizePlaylistTitle(title: unknown): string {
  return String(title ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function extractVideoIds(videos: unknown): string[] {
  if (!Array.isArray(videos)) return [];
  const out: string[] = [];
  for (const entry of videos) {
    if (typeof entry === "string" && entry.trim()) {
      out.push(entry.trim());
    } else if (entry && typeof entry === "object" && typeof (entry as any).videoId === "string") {
      const vid = (entry as any).videoId.trim();
      if (vid) out.push(vid);
    }
  }
  return out;
}

export function uniqueVideoSet(videos: unknown): Set<string> {
  return new Set(extractVideoIds(videos));
}

export function videoSetsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const id of a) {
    if (!b.has(id)) return false;
  }
  return true;
}

export function isVideoSubset(subset: Set<string>, superset: Set<string>): boolean {
  for (const id of subset) {
    if (!superset.has(id)) return false;
  }
  return true;
}

export function videoOverlapRatio(a: Set<string>, b: Set<string>): number {
  const minSize = Math.min(a.size, b.size);
  if (minSize === 0) return a.size === 0 && b.size === 0 ? 1 : 0;
  let shared = 0;
  for (const id of a) {
    if (b.has(id)) shared++;
  }
  return shared / minSize;
}

export function playlistContentSignature(title: unknown, videos: unknown): string {
  const normTitle = normalizePlaylistTitle(title);
  const sortedIds = [...uniqueVideoSet(videos)].sort();
  return `${normTitle}\u0000${sortedIds.join(",")}`;
}

export function mergeMissingVideos(baseVideos: string[], incomingVideos: string[]): string[] {
  const seen = new Set(baseVideos);
  const merged = [...baseVideos];
  for (const vid of incomingVideos) {
    if (vid && !seen.has(vid)) {
      seen.add(vid);
      merged.push(vid);
    }
  }
  return merged;
}

function isValidLocalId(id: unknown): id is string {
  return typeof id === "string" && id.startsWith("local-") && id.length > "local-".length;
}

/**
 * Plan a deduplicated local playlist import against the existing local library.
 *
 * Matching precedence:
 * 1. Exact `local-*` ID match -> skip if identical/subset, else merge missing videos.
 * 2. Exact content match (same normalized title + identical unique video set) -> skip.
 * 3. Same normalized title + non-empty overlapping video set (>= 50% of smaller set) ->
 *    skip if incoming is a subset of existing, else merge missing videos into existing.
 * 4. Otherwise -> create a new local playlist (preserving a valid `local-*` ID if supplied).
 */
export function planPlaylistImport(
  existingLocal: Playlist[],
  incomingList: PlaylistExport[]
): PlannedPlaylistImport {
  const working: Playlist[] = existingLocal.map((p) => ({
    ...p,
    videos: extractVideoIds(p.videos),
  }));
  const existingIds = new Set(working.map((p) => p.id));
  const createdIds = new Set<string>();
  const updatedById = new Map<string, Playlist>();
  let imported = 0;
  let merged = 0;
  let skipped = 0;

  for (const raw of incomingList) {
    const incomingVideos = mergeMissingVideos([], extractVideoIds(raw?.videos));
    const incomingSet = new Set(incomingVideos);
    const incomingTitle = (raw?.title || "").trim() || "Untitled Playlist";
    const incomingNormTitle = normalizePlaylistTitle(incomingTitle);
    const incomingId = isValidLocalId(raw?.id) ? raw.id : "";

    let target: Playlist | undefined;

    if (incomingId) {
      target = working.find((p) => p.id === incomingId);
    }

    if (!target) {
      target = working.find(
        (p) =>
          normalizePlaylistTitle(p.title) === incomingNormTitle &&
          videoSetsEqual(new Set(p.videos), incomingSet)
      );
    }

    if (!target && incomingSet.size > 0) {
      let bestMatch: Playlist | undefined;
      let bestScore = 0;
      for (const candidate of working) {
        if (normalizePlaylistTitle(candidate.title) !== incomingNormTitle) continue;
        const candSet = new Set(candidate.videos);
        if (candSet.size === 0) continue;
        const ratio = videoOverlapRatio(candSet, incomingSet);
        if (ratio >= OVERLAP_MERGE_THRESHOLD && ratio > bestScore) {
          bestScore = ratio;
          bestMatch = candidate;
        }
      }
      target = bestMatch;
    }

    if (target) {
      const targetSet = new Set(target.videos);
      if (isVideoSubset(incomingSet, targetSet)) {
        skipped++;
        continue;
      }
      target.videos = mergeMissingVideos(target.videos, incomingVideos);
      target.timestamp = Math.max(target.timestamp || 0, raw?.timestamp || Date.now());
      if (existingIds.has(target.id)) {
        updatedById.set(target.id, target);
      }
      merged++;
      continue;
    }

    const assignedId =
      incomingId && !existingIds.has(incomingId) && !createdIds.has(incomingId) ? incomingId : "";
    const created: Playlist = {
      id: assignedId,
      title: incomingTitle,
      videos: incomingVideos,
      timestamp: raw?.timestamp || Date.now(),
      saved: false,
      isLocal: true,
    };
    if (assignedId) createdIds.add(assignedId);
    working.push(created);
    imported++;
  }

  const toCreate = working.slice(existingLocal.length);
  const toUpdate = [...updatedById.values()];
  return {
    toCreate,
    toUpdate,
    summary: { imported, merged, skipped, total: incomingList.length },
  };
}

export function formatImportSummaryMessage(summary: PlaylistImportSummary): string {
  if (summary.total === 0) return "No playlists found in file.";
  if (summary.imported === 0 && summary.merged === 0 && summary.skipped > 0) {
    return `All ${summary.skipped} playlist${summary.skipped === 1 ? "" : "s"} already exist — no duplicates created.`;
  }
  const parts: string[] = [];
  if (summary.imported > 0) parts.push(`${summary.imported} imported`);
  if (summary.merged > 0) parts.push(`${summary.merged} merged`);
  if (summary.skipped > 0) parts.push(`${summary.skipped} identical skipped`);
  return `Import complete: ${parts.join(", ")}.`;
}

/**
 * Find exact-duplicate local playlist groups (same normalized title and identical
 * unique video set). Selects the best canonical copy to keep in each group.
 */
export function findDuplicatePlaylistGroups(
  playlists: Playlist[],
  options: { favoriteId?: string | null; pinnedIds?: string[] } = {}
): DuplicatePlaylistGroup[] {
  const localOnly = playlists.filter((p) => p && (p.isLocal || p.id?.startsWith("local-")));
  const pinnedSet = new Set(options.pinnedIds ?? []);
  const favoriteId = options.favoriteId ?? null;

  const groups = new Map<string, Playlist[]>();
  for (const p of localOnly) {
    const key = playlistContentSignature(p.title, p.videos);
    const list = groups.get(key);
    if (list) list.push(p);
    else groups.set(key, [p]);
  }

  const scoreKeep = (p: Playlist): [number, number, number, number, string] => [
    p.id === favoriteId ? 0 : 1,
    pinnedSet.has(p.id) ? 0 : 1,
    -(Number(p.revision) || 0),
    Number(p.timestamp) || Number.MAX_SAFE_INTEGER,
    p.id,
  ];

  const compareKeep = (a: Playlist, b: Playlist): number => {
    const sa = scoreKeep(a);
    const sb = scoreKeep(b);
    for (let i = 0; i < 4; i++) {
      if (sa[i] !== sb[i]) return (sa[i] as number) - (sb[i] as number);
    }
    return String(sa[4]).localeCompare(String(sb[4]));
  };

  const result: DuplicatePlaylistGroup[] = [];
  for (const [key, items] of groups) {
    if (items.length < 2) continue;
    const sorted = [...items].sort(compareKeep);
    const [keep, ...duplicates] = sorted;
    result.push({
      key,
      title: keep.title || "Untitled Playlist",
      videoCount: extractVideoIds(keep.videos).length,
      keep,
      duplicates,
    });
  }

  return result.sort((a, b) => a.title.localeCompare(b.title));
}
