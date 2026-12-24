import { describe, expect, it } from "vitest";
import { nextUniqueDefaultTitle } from "../../../shared/playlist-naming.js";
import { readManageSelectParam, resolvePageForPlaylist } from "./manage-query";

describe("nextUniqueDefaultTitle", () => {
  it("uses base default name when unused and auto-increments collisions", () => {
    expect(nextUniqueDefaultTitle(undefined, [])).toBe("New local playlist");
    expect(nextUniqueDefaultTitle("New local playlist", ["New local playlist"])).toBe(
      "New local playlist 2"
    );
    expect(
      nextUniqueDefaultTitle("New local playlist", [
        "New local playlist",
        "New local playlist 2",
        "new local playlist 3",
      ])
    ).toBe("New local playlist 4");
  });

  it("fills gaps if an earlier numbered default was deleted", () => {
    expect(
      nextUniqueDefaultTitle("New local playlist", ["New local playlist", "New local playlist 3"])
    ).toBe("New local playlist 2");
  });

  it("preserves user-chosen custom titles even if duplicates exist", () => {
    expect(nextUniqueDefaultTitle("My Study Mix", ["My Study Mix"])).toBe("My Study Mix");
  });
});

describe("manage-query helpers", () => {
  it("parses ?select= from hash routes cleanly", () => {
    expect(readManageSelectParam("#/manage?select=local-abc")).toBe("local-abc");
    expect(readManageSelectParam("#/manage?foo=1&select=PL%20123")).toBe("PL 123");
    expect(readManageSelectParam("#/manage")).toBeNull();
    expect(readManageSelectParam("#/manage?select=")).toBeNull();
  });

  it("computes the exact 1-based page for a pre-selected playlist", () => {
    const items = Array.from({ length: 45 }, (_, i) => ({ id: `local-${i}` }));
    expect(resolvePageForPlaylist(items, "local-0", 20)).toBe(1);
    expect(resolvePageForPlaylist(items, "local-20", 20)).toBe(2);
    expect(resolvePageForPlaylist(items, "local-44", 20)).toBe(3);
    expect(resolvePageForPlaylist(items, "local-missing", 20)).toBeNull();
  });
});
