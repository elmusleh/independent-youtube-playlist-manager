/** Extract `?select=<playlistId>` from the hash URL (e.g. `#/manage?select=local-123`). */
export function readManageSelectParam(hash: string): string | null {
  if (!hash) return null;
  const qIndex = hash.indexOf("?");
  if (qIndex === -1) return null;
  const val = new URLSearchParams(hash.slice(qIndex + 1)).get("select");
  return val && val.trim().length > 0 ? val.trim() : null;
}

/** Remove `?select=...` from the current Manage URL without adding a history entry. */
export function clearManageSelectParam(): void {
  if (typeof location === "undefined" || typeof history === "undefined") return;
  const hash = location.hash || "";
  const qIndex = hash.indexOf("?");
  if (qIndex === -1) return;
  const base = hash.slice(0, qIndex);
  const params = new URLSearchParams(hash.slice(qIndex + 1));
  if (!params.has("select")) return;
  params.delete("select");
  const nextHash = params.toString() ? `${base}?${params.toString()}` : base;
  history.replaceState(history.state, "", nextHash);
}

/** Compute the 1-based page number containing `targetId`, or null if absent. */
export function resolvePageForPlaylist(
  items: ReadonlyArray<{ id: string }>,
  targetId: string,
  pageSize: number
): number | null {
  const idx = items.findIndex((item) => item.id === targetId);
  if (idx === -1) return null;
  const safeSize = Math.max(1, Math.floor(pageSize) || 20);
  return Math.floor(idx / safeSize) + 1;
}

/** Consume `?select=<id>` from the Manage hash route and scroll the selected row into view. */
export function consumeManagePreselect(
  allPlaylists: ReadonlyArray<{ id: string }>,
  filteredPlaylists: ReadonlyArray<{ id: string }>,
  pageSize: number,
  clearSearch: () => void
): { selectedId: string; page: number | null } | null {
  const preselectId = readManageSelectParam(typeof location !== "undefined" ? location.hash : "");
  if (!preselectId || !allPlaylists.some((p) => p.id === preselectId)) return null;
  let visible = filteredPlaylists;
  if (!visible.some((p) => p.id === preselectId)) {
    clearSearch();
    visible = allPlaylists;
  }
  const page = resolvePageForPlaylist(visible, preselectId, pageSize);
  clearManageSelectParam();
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() =>
      document.querySelector(".list-row.selected")?.scrollIntoView({ block: "center" })
    );
  }
  return { selectedId: preselectId, page };
}
