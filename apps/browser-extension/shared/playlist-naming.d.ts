export const DEFAULT_LOCAL_PLAYLIST_TITLE: string;
export function nextUniqueDefaultTitle(
  requestedTitle: string | undefined | null,
  existingTitles: Iterable<string | undefined | null>
): string;
