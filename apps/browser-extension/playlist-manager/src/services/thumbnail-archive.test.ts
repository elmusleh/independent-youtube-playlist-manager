import { expect, it, vi, beforeEach, afterEach } from "vitest";
const images = vi.hoisted(() => new Map<string, string>());
vi.mock("idb-keyval", () => ({
  createStore: () => ({}),
  get: async (id: string) => images.get(id),
  set: async (id: string, data: string) => images.set(id, data),
  clear: async () => images.clear(),
  entries: async () => [...images.entries()],
}));
import {
  archiveThumbnail,
  readArchivedThumbnail,
  restoreThumbnails,
  clearArchivedThumbnails,
  validThumbnail,
  estimateDataUriBytes,
  formatByteSize,
  getThumbnailArchiveStats,
  compactThumbnailBlob,
} from "./thumbnail-archive";
beforeEach(() => images.clear());
afterEach(() => vi.unstubAllGlobals());
it("serves a preserved image without contacting YouTube, even when the video is deleted", async () => {
  images.set("dQw4w9WgXcQ", "data:image/jpeg;base64,YWJj");
  const network = vi.fn();
  vi.stubGlobal("fetch", network);
  expect(await archiveThumbnail("dQw4w9WgXcQ")).toBe("data:image/jpeg;base64,YWJj");
  expect(network).not.toHaveBeenCalled();
});
it("does not download without the optional host permission", async () => {
  vi.stubGlobal("browser", { permissions: { contains: async () => false } });
  const network = vi.fn();
  vi.stubGlobal("fetch", network);
  expect(await archiveThumbnail("dQw4w9WgXcQ")).toBeUndefined();
  expect(network).not.toHaveBeenCalled();
});
it("archives image bytes, preserves them on restore, and supports explicit deletion", async () => {
  vi.stubGlobal("browser", { permissions: { contains: async () => true } });
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      headers: new Headers(),
      blob: async () => new Blob(["abc"], { type: "image/jpeg" }),
    })
  );
  const saved = await archiveThumbnail("dQw4w9WgXcQ");
  expect(saved).toMatch(/^data:image\/jpeg;base64,/);
  await restoreThumbnails({ dQw4w9WgXcQ: "data:image/jpeg;base64,ZGVm" });
  expect(await readArchivedThumbnail("dQw4w9WgXcQ")).toBe(saved);
  await clearArchivedThumbnails();
  expect(await readArchivedThumbnail("dQw4w9WgXcQ")).toBeUndefined();
});
it("rejects active content and oversized images in imported backups", async () => {
  expect(validThumbnail("data:image/svg+xml;base64,YWJj")).toBe(false);
  expect(validThumbnail("https://untrusted.invalid/image.png")).toBe(false);
  expect(validThumbnail("data:image/jpeg;base64," + "A".repeat(800000))).toBe(false);
  await expect(restoreThumbnails({ bad: "data:image/jpeg;base64,YWJj" })).rejects.toThrow();
});
it("reports accurate saved thumbnail count, decoded byte sizes, and human-readable formatting", async () => {
  expect(estimateDataUriBytes("data:image/jpeg;base64,YWJj")).toBe(3);
  expect(estimateDataUriBytes("data:image/jpeg;base64,YWI=")).toBe(2);
  expect(formatByteSize(0)).toBe("0 B");
  expect(formatByteSize(512)).toBe("512 B");
  expect(formatByteSize(2048)).toBe("2.0 KB");
  expect(formatByteSize(1572864)).toBe("1.50 MB");

  expect(await getThumbnailArchiveStats()).toEqual({ count: 0, bytes: 0 });
  images.set("dQw4w9WgXcQ", "data:image/jpeg;base64,YWJj");
  images.set("9bZkp7q19f0", "data:image/png;base64,YWI=");
  expect(await getThumbnailArchiveStats()).toEqual({ count: 2, bytes: 5 });

  await clearArchivedThumbnails();
  expect(await getThumbnailArchiveStats()).toEqual({ count: 0, bytes: 0 });
});
it("falls back cleanly to original blob when ImageBitmap downscaling is unavailable", async () => {
  const original = new Blob(["raw-jpeg-bytes"], { type: "image/jpeg" });
  expect(await compactThumbnailBlob(original)).toBe(original);
});
