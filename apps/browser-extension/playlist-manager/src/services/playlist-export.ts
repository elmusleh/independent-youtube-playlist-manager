import type { PlaylistExport } from "../types/model";

export type PlaylistExportFormat = "json" | "csv" | "m3u";

export interface SerializedExport {
  content: string;
  mimeType: string;
  extension: string;
}

const VALID_ID = /^[A-Za-z0-9_-]{11}$/;
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function extractVideoId(raw: string): string | null {
  const s = (raw || "").trim();
  if (VALID_ID.test(s)) return s;
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase();
    if (host === "youtu.be") {
      const m = u.pathname.match(/^\/([\w-]{11})\/?$/);
      return m ? m[1] : null;
    }
    if (host === "youtube.com" || host.endsWith(".youtube.com")) {
      if (u.pathname === "/watch" || u.pathname === "/watch/") {
        const v = u.searchParams.get("v")?.trim() || "";
        return VALID_ID.test(v) ? v : null;
      }
      const m = u.pathname.match(/^\/(?:shorts|live|embed|v|watch)\/([\w-]{11})\/?$/);
      return m ? m[1] : null;
    }
  } catch {
    /* ignore non-URL */
  }
  return null;
}

function escapeCsvCell(value: unknown, neutralizeFormula = false): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (neutralizeFormula && text.length > 0 && FORMULA_PREFIX.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function cleanM3uText(value: unknown): string {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .trim();
}

export function serializePlaylists(
  playlists: PlaylistExport[],
  format: PlaylistExportFormat
): SerializedExport {
  if (format === "json") {
    return {
      content: JSON.stringify(playlists, null, 2),
      mimeType: "application/json;charset=utf-8",
      extension: "json",
    };
  }

  if (format === "csv") {
    const header =
      "playlist_title,position,video_id,url,title,channel,duration_seconds,duration_iso,views,published_at";
    const rows: string[] = [header];
    for (const pl of playlists) {
      const plTitle = pl.title || "Untitled Playlist";
      const meta = (pl.metadata || {}) as Record<string, any>;
      (pl.videos || []).forEach((vid, idx) => {
        const m = meta[vid] || {};
        rows.push(
          [
            escapeCsvCell(plTitle, true),
            escapeCsvCell(idx + 1),
            escapeCsvCell(vid),
            escapeCsvCell(`https://www.youtube.com/watch?v=${vid}`),
            escapeCsvCell(m.title || "", true),
            escapeCsvCell(m.channel || "", true),
            escapeCsvCell(m.durationSeconds ?? ""),
            escapeCsvCell(m.durationISO || ""),
            escapeCsvCell(m.viewCount ?? ""),
            escapeCsvCell(m.publishedAt || ""),
          ].join(",")
        );
      });
    }
    return {
      content: "\uFEFF" + rows.join("\r\n") + "\r\n",
      mimeType: "text/csv;charset=utf-8",
      extension: "csv",
    };
  }

  // M3U / Extended M3U
  const lines: string[] = ["#EXTM3U"];
  for (const pl of playlists) {
    const plTitle = cleanM3uText(pl.title || "Untitled Playlist");
    lines.push(`#PLAYLIST:${plTitle}`);
    const meta = (pl.metadata || {}) as Record<string, any>;
    for (const vid of pl.videos || []) {
      const m = meta[vid] || {};
      const rawDur = Number(m.durationSeconds);
      const dur = Number.isFinite(rawDur) && rawDur > 0 ? Math.round(rawDur) : -1;
      const labelParts = [cleanM3uText(m.channel), cleanM3uText(m.title)].filter(Boolean);
      const label = labelParts.length > 0 ? labelParts.join(" - ") : vid;
      lines.push(`#EXTINF:${dur},${label}`);
      lines.push(`https://www.youtube.com/watch?v=${vid}`);
    }
  }
  return {
    content: lines.join("\n") + "\n",
    mimeType: "audio/x-mpegurl;charset=utf-8",
    extension: "m3u",
  };
}

export function buildExportFilename(
  playlists: PlaylistExport[],
  format: PlaylistExportFormat
): string {
  const ext = format === "m3u" ? "m3u" : format === "csv" ? "csv" : "json";
  if (playlists.length === 1 && playlists[0]?.title) {
    const slug = playlists[0].title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    if (slug) return `${slug}.${ext}`;
  }
  return `playlists-export.${ext}`;
}

export function downloadExportedPlaylists(
  playlists: PlaylistExport[],
  format: PlaylistExportFormat
): void {
  const { content, mimeType } = serializePlaylists(playlists, format);
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = buildExportFilename(playlists, format);
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function parseCsvRows(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

function fallbackTitleFromFilename(filename: string): string {
  const base = (filename || "").replace(/\.[^.]+$/, "").trim();
  return base || "Imported Playlist";
}

function parseCsvPlaylists(text: string, filename: string): PlaylistExport[] {
  const rows = parseCsvRows(text);
  if (rows.length === 0) throw new Error("CSV file is empty.");
  const first = rows[0].map((c) => c.trim().toLowerCase());
  const hasHeader =
    first.includes("video_id") || first.includes("url") || first.includes("playlist_title");
  const start = hasHeader ? 1 : 0;
  const col = (name: string) => (hasHeader ? first.indexOf(name) : -1);
  const idxTitle = col("playlist_title");
  const idxId = col("video_id");
  const idxUrl = col("url");
  const idxVTitle = col("title");
  const idxChan = col("channel");
  const idxDur = col("duration_seconds");
  const idxDurIso = col("duration_iso");
  const idxViews = col("views");
  const idxPublished = col("published_at");

  const defaultName = fallbackTitleFromFilename(filename);
  const groups = new Map<string, PlaylistExport>();

  for (let i = start; i < rows.length; i++) {
    const r = rows[i];
    let vid: string | null = null;
    if (idxId >= 0) vid = extractVideoId(r[idxId] || "");
    if (!vid && idxUrl >= 0) vid = extractVideoId(r[idxUrl] || "");
    if (!vid) {
      for (const cell of r) {
        vid = extractVideoId(cell);
        if (vid) break;
      }
    }
    if (!vid) continue;
    const plName = (idxTitle >= 0 ? r[idxTitle]?.trim() : "") || defaultName;
    let pl = groups.get(plName);
    if (!pl) {
      pl = { title: plName, videos: [], timestamp: Date.now(), metadata: {} };
      groups.set(plName, pl);
    }
    if (!pl.videos.includes(vid)) pl.videos.push(vid);
    const vTitle = idxVTitle >= 0 ? r[idxVTitle]?.trim() : "";
    const channel = idxChan >= 0 ? r[idxChan]?.trim() : "";
    const dur = idxDur >= 0 ? Number(r[idxDur]) : NaN;
    const durIso = idxDurIso >= 0 ? r[idxDurIso]?.trim() : "";
    const viewsRaw = idxViews >= 0 && r[idxViews]?.trim() !== "" ? Number(r[idxViews]) : NaN;
    const publishedAt = idxPublished >= 0 ? r[idxPublished]?.trim() : "";
    const hasDur = Number.isFinite(dur) && dur > 0;
    const hasViews = Number.isFinite(viewsRaw) && viewsRaw >= 0;
    if (vTitle || channel || hasDur || durIso || hasViews || publishedAt) {
      pl.metadata![vid] = {
        videoId: vid,
        ...(vTitle ? { title: vTitle } : {}),
        ...(channel ? { channel } : {}),
        ...(hasDur ? { durationSeconds: dur } : {}),
        ...(durIso ? { durationISO: durIso } : {}),
        ...(hasViews ? { viewCount: Math.floor(viewsRaw) } : {}),
        ...(publishedAt ? { publishedAt } : {}),
      } as any;
    }
  }
  const list = [...groups.values()].filter((p) => p.videos.length > 0);
  if (list.length === 0) throw new Error("No valid YouTube video IDs found in CSV.");
  return list;
}

function parseM3uPlaylists(text: string, filename: string): PlaylistExport[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const defaultName = fallbackTitleFromFilename(filename);
  const playlists: PlaylistExport[] = [];
  let current: PlaylistExport | null = null;
  let pendingExtinf: { duration?: number; label?: string } | null = null;

  const ensureCurrent = () => {
    if (!current) {
      current = { title: defaultName, videos: [], timestamp: Date.now(), metadata: {} };
      playlists.push(current);
    }
    return current;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith("#PLAYLIST:")) {
      const title = line.slice("#PLAYLIST:".length).trim() || defaultName;
      current = { title, videos: [], timestamp: Date.now(), metadata: {} };
      playlists.push(current);
      pendingExtinf = null;
      continue;
    }
    if (line.startsWith("#EXTINF:")) {
      const rest = line.slice("#EXTINF:".length);
      const comma = rest.indexOf(",");
      const dur = Number(comma >= 0 ? rest.slice(0, comma) : rest);
      const label = comma >= 0 ? rest.slice(comma + 1).trim() : "";
      pendingExtinf = {
        duration: Number.isFinite(dur) && dur > 0 ? dur : undefined,
        label: label || undefined,
      };
      continue;
    }
    if (line.startsWith("#")) continue;
    const vid = extractVideoId(line);
    if (!vid) {
      pendingExtinf = null;
      continue;
    }
    const target = ensureCurrent();
    if (!target.videos.includes(vid)) target.videos.push(vid);
    if (pendingExtinf && (pendingExtinf.label || pendingExtinf.duration)) {
      const dash = pendingExtinf.label?.indexOf(" - ") ?? -1;
      const channel = dash > 0 ? pendingExtinf.label!.slice(0, dash).trim() : undefined;
      const title = dash > 0 ? pendingExtinf.label!.slice(dash + 3).trim() : pendingExtinf.label;
      target.metadata![vid] = {
        videoId: vid,
        ...(title ? { title } : {}),
        ...(channel ? { channel } : {}),
        ...(pendingExtinf.duration ? { durationSeconds: pendingExtinf.duration } : {}),
      } as any;
    }
    pendingExtinf = null;
  }

  const nonEmpty = playlists.filter((p) => p.videos.length > 0);
  if (nonEmpty.length === 0) throw new Error("No valid YouTube video URLs found in M3U file.");
  return nonEmpty;
}

export function parseImportedPlaylistsFile(text: string, filename = ""): PlaylistExport[] {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  const lower = filename.toLowerCase();
  if (lower.endsWith(".m3u") || lower.endsWith(".m3u8") || trimmed.startsWith("#EXTM3U")) {
    return parseM3uPlaylists(trimmed, filename);
  }
  if (lower.endsWith(".csv") || (!trimmed.startsWith("[") && !trimmed.startsWith("{"))) {
    return parseCsvPlaylists(trimmed, filename);
  }
  const parsed = JSON.parse(trimmed);
  if (
    !Array.isArray(parsed) ||
    !parsed.every((item) => item && typeof item === "object" && Array.isArray(item.videos))
  ) {
    throw new Error("Invalid JSON playlist export.");
  }
  return parsed as PlaylistExport[];
}
