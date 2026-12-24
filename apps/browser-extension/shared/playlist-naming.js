export const DEFAULT_LOCAL_PLAYLIST_TITLE = "New local playlist";

const AUTO_INCREMENT_TITLES = new Set([
  "new local playlist",
  "new playlist",
  "saved youtube playlist",
]);

/**
 * Auto-increment generic default playlist titles ("New local playlist",
 * "New local playlist 2", "New local playlist 3", ...) while preserving
 * user-chosen custom titles verbatim (manual duplicates remain allowed).
 *
 * @param {string | undefined | null} requestedTitle
 * @param {Iterable<string | undefined | null>} existingTitles
 * @returns {string}
 */
export function nextUniqueDefaultTitle(requestedTitle, existingTitles) {
  const trimmed = typeof requestedTitle === "string" ? requestedTitle.trim() : "";
  const base = trimmed || DEFAULT_LOCAL_PLAYLIST_TITLE;
  if (!AUTO_INCREMENT_TITLES.has(base.toLowerCase())) return base;

  const used = new Set();
  for (const title of existingTitles || []) {
    if (typeof title === "string") used.add(title.trim().toLowerCase());
  }

  if (!used.has(base.toLowerCase())) return base;
  let n = 2;
  while (used.has(`${base.toLowerCase()} ${n}`)) n += 1;
  return `${base} ${n}`;
}
