import { createStore, get, set, entries, clear } from "idb-keyval";

const store = createStore("yph_thumbnail_archive_v1", "images");
export const THUMBNAIL_ORIGINS = ["https://i.ytimg.com/*"];
const MAX_BYTES = 512 * 1024;
const COMPACT_WIDTH = 120;
const COMPACT_HEIGHT = 68;
const COMPACT_QUALITY = 0.78;
const pending = new Map<string, Promise<string | undefined>>();
let active = 0;
const queue: (() => void)[] = [];

function notifyThumbnailsChanged() {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new Event("thumbnails-changed"));
  }
}

export function validThumbnail(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= MAX_BYTES * 1.4 &&
    /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  );
}

/** Estimate decoded binary byte length of a base64 data URI. */
export function estimateDataUriBytes(dataUri: string): number {
  const comma = dataUri.indexOf(",");
  if (comma < 0) return 0;
  const b64 = dataUri.slice(comma + 1);
  if (!b64) return 0;
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

/** Format byte sizes into readable labels (`0 B`, `4.2 KB`, `1.8 MB`). */
export function formatByteSize(bytes: number): string {
  const safe = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (safe < 1024) return `${Math.round(safe)} B`;
  if (safe < 1024 * 1024) return `${(safe / 1024).toFixed(1)} KB`;
  return `${(safe / (1024 * 1024)).toFixed(2)} MB`;
}

export async function getThumbnailArchiveStats(): Promise<{ count: number; bytes: number }> {
  try {
    const items = await entries<string, string>(store);
    let bytes = 0;
    for (const [, data] of items) {
      if (typeof data === "string") bytes += estimateDataUriBytes(data);
    }
    return { count: items.length, bytes };
  } catch {
    return { count: 0, bytes: 0 };
  }
}

/**
 * Center-crop 4:3 YouTube default thumbnails (120x90) to 16:9 (120x68) JPEG so
 * archived previews stay compact (~2-5 KB each). Falls back safely to the
 * original blob when canvas/ImageBitmap APIs are unavailable.
 */
export async function compactThumbnailBlob(blob: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== "function") return blob;
  try {
    const bitmap = await createImageBitmap(blob);
    try {
      const targetRatio = COMPACT_WIDTH / COMPACT_HEIGHT;
      const srcRatio = bitmap.width / bitmap.height;
      let sx = 0;
      let sy = 0;
      let sw = bitmap.width;
      let sh = bitmap.height;
      if (srcRatio < targetRatio) {
        sh = Math.round(bitmap.width / targetRatio);
        sy = Math.max(0, Math.floor((bitmap.height - sh) / 2));
      } else if (srcRatio > targetRatio) {
        sw = Math.round(bitmap.height * targetRatio);
        sx = Math.max(0, Math.floor((bitmap.width - sw) / 2));
      }

      let outBlob: Blob | null = null;
      if (typeof OffscreenCanvas !== "undefined") {
        const canvas = new OffscreenCanvas(COMPACT_WIDTH, COMPACT_HEIGHT);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, COMPACT_WIDTH, COMPACT_HEIGHT);
          outBlob = await canvas.convertToBlob({ type: "image/jpeg", quality: COMPACT_QUALITY });
        }
      } else if (typeof document !== "undefined") {
        const canvas = document.createElement("canvas");
        canvas.width = COMPACT_WIDTH;
        canvas.height = COMPACT_HEIGHT;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, COMPACT_WIDTH, COMPACT_HEIGHT);
          outBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, "image/jpeg", COMPACT_QUALITY)
          );
        }
      }

      if (outBlob && outBlob.size > 0 && outBlob.size < blob.size) return outBlob;
    } finally {
      bitmap.close?.();
    }
  } catch {
    /* keep original blob */
  }
  return blob;
}

export async function archivedThumbnails(): Promise<Record<string, string>> {
  return Object.fromEntries(await entries<string, string>(store));
}
export async function clearArchivedThumbnails(): Promise<void> {
  await clear(store);
  notifyThumbnailsChanged();
}
export async function restoreThumbnails(images: Record<string, string>): Promise<void> {
  for (const [id, data] of Object.entries(images)) {
    if (!/^[\w-]{11}$/.test(id) || !validThumbnail(data))
      throw new Error("Invalid saved thumbnail.");
    if (!(await get(id, store))) await set(id, data, store);
  }
  notifyThumbnailsChanged();
}

export async function readArchivedThumbnail(id: string): Promise<string | undefined> {
  try {
    return await get<string>(id, store);
  } catch {
    return undefined;
  }
}

export function archiveThumbnail(id: string): Promise<string | undefined> {
  if (!/^[\w-]{11}$/.test(id)) return Promise.resolve(undefined);
  if (pending.has(id)) return pending.get(id)!;
  const task = (async () => {
    const saved = await readArchivedThumbnail(id);
    if (saved) return saved;
    const api = (globalThis as any).browser || (globalThis as any).chrome;
    if (!(await api?.permissions?.contains({ origins: THUMBNAIL_ORIGINS }))) return;
    if (active >= 4) await new Promise<void>((resolve) => queue.push(resolve));
    else active++;
    try {
      // Permissions may have been revoked while this image waited for a slot.
      if (!(await api.permissions.contains({ origins: THUMBNAIL_ORIGINS }))) return;
      const response = await fetch(`https://i.ytimg.com/vi/${id}/default.jpg`, {
        credentials: "omit",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok || Number(response.headers.get("content-length")) > MAX_BYTES) return;
      const rawBlob = await response.blob();
      if (
        !/^image\/(jpeg|png|webp)$/.test(rawBlob.type) ||
        !rawBlob.size ||
        rawBlob.size > MAX_BYTES
      )
        return;
      const blob = await compactThumbnailBlob(rawBlob);
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      if (!validThumbnail(data)) return;
      await set(id, data, store);
      notifyThumbnailsChanged();
      return data;
    } finally {
      const next = queue.shift();
      if (next) next();
      else active--;
    }
  })()
    .catch(() => undefined)
    .finally(() => pending.delete(id));
  pending.set(id, task);
  return task;
}
