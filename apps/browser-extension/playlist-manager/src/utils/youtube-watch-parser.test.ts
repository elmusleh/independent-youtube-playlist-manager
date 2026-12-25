import { describe, expect, it } from "vitest";
import {
  classifyPlayability,
  extractJsonObjectAfter,
  formatUnavailableInfo,
  parseEmbedPageHtml,
  parseWatchPageHtml,
} from "./youtube-watch-parser";
import { hasChannel, hasTitle } from "./metadata-completeness";
import { normalizeVideoMeta } from "../services/schema-normalizer";
import { unavailableReason } from "./metadata-queue";

describe("classifyPlayability", () => {
  it("classifies age-restricted LOGIN_REQUIRED as non-terminal age_restricted, not private", () => {
    const res = classifyPlayability("LOGIN_REQUIRED", "Sign in to confirm your age");
    expect(res.reasonKind).toBe("age_restricted");
    expect(res.isPrivate).toBe(false);
    expect(res.isTerminal).toBe(false);
    expect(res.statusDetail).toContain("confirm your age");
  });

  it("classifies bot-check LOGIN_REQUIRED as non-terminal bot_blocked", () => {
    const res = classifyPlayability("LOGIN_REQUIRED", "Sign in to confirm you’re not a bot");
    expect(res.reasonKind).toBe("bot_blocked");
    expect(res.isPrivate).toBe(false);
    expect(res.isTerminal).toBe(false);
  });

  it("classifies private LOGIN_REQUIRED as terminal private", () => {
    const res = classifyPlayability("LOGIN_REQUIRED", "This video is private");
    expect(res.reasonKind).toBe("private");
    expect(res.isPrivate).toBe(true);
    expect(res.isTerminal).toBe(true);
  });

  it("classifies ERROR as terminal deleted", () => {
    const res = classifyPlayability(
      "ERROR",
      "Video unavailable",
      "This video has been removed by the uploader"
    );
    expect(res.reasonKind).toBe("deleted");
    expect(res.isDeleted).toBe(true);
    expect(res.isTerminal).toBe(true);
    expect(res.statusDetail).toContain("removed by the uploader");
  });

  it("classifies embed-disabled UNPLAYABLE as non-terminal embed_disabled", () => {
    const res = classifyPlayability(
      "UNPLAYABLE",
      "Playback on other websites has been disabled by the video owner"
    );
    expect(res.reasonKind).toBe("embed_disabled");
    expect(res.isBroken).toBe(false);
    expect(res.isTerminal).toBe(false);
  });

  it("does not mark UNPLAYABLE as broken when usable details are present", () => {
    const res = classifyPlayability("UNPLAYABLE", "Something went wrong", "", true);
    expect(res.isBroken).toBe(false);
    expect(res.isTerminal).toBe(false);
  });
});

describe("extractJsonObjectAfter & parseWatchPageHtml", () => {
  it("extracts balanced JSON objects containing semicolons and escaped quotes", () => {
    const html = `var ytInitialPlayerResponse = {"videoDetails":{"title":"A; \\"B\\" {C}","author":"Chan","lengthSeconds":"125"},"playabilityStatus":{"status":"OK"}}; var next = 1;`;
    const raw = extractJsonObjectAfter(html, "var ytInitialPlayerResponse =");
    expect(raw).toBeTruthy();
    const parsed = parseWatchPageHtml(html);
    expect(parsed?.title).toBe('A; "B" {C}');
    expect(parsed?.channel).toBe("Chan");
    expect(parsed?.lengthSeconds).toBe(125);
    expect(parsed?.duration).toBe("PT2M5S");
  });

  it("marks age-restricted watch pages for credentialed retry without false private flag", () => {
    const html = `var ytInitialPlayerResponse = {"playabilityStatus":{"status":"LOGIN_REQUIRED","reason":"Sign in to confirm your age"}};`;
    const parsed = parseWatchPageHtml(html);
    expect(parsed?.unavailableReason).toBe("age_restricted");
    expect(parsed?.isPrivate).toBe(false);
    expect(parsed?.retryWithCredentials).toBe(true);
  });

  it("falls back to HTML meta tags when ytInitialPlayerResponse is absent", () => {
    const html = `
      <html><head>
        <meta name="title" content="Fallback &amp; Title">
        <link itemprop="name" content="Fallback Channel">
        <meta itemprop="duration" content="PT4M12S">
        <meta itemprop="interactionCount" content="4200">
      </head></html>
    `;
    const parsed = parseWatchPageHtml(html);
    expect(parsed?.title).toBe("Fallback & Title");
    expect(parsed?.channel).toBe("Fallback Channel");
    expect(parsed?.duration).toBe("PT4M12S");
    expect(parsed?.viewCount).toBe(4200);
  });

  it("decodes HTML entities in a single pass without double-unescaping", () => {
    const html = `<html><head><meta name="title" content="&amp;quot;A &amp;amp; B&amp;quot; &#39;C&#x27; &lt;1&gt;"></head></html>`;
    const parsed = parseWatchPageHtml(html);
    expect(parsed?.title).toBe("&quot;A &amp; B&quot; 'C' <1>");
  });

  it("parses embedded_player_response JSON from /embed HTML", () => {
    const embedded = JSON.stringify({
      previewPlayabilityStatus: { status: "OK" },
      embedPreview: {
        thumbnailPreviewRenderer: {
          title: { runs: [{ text: "Embedded Title" }] },
          videoDurationSeconds: "95",
        },
      },
    });
    const html = `<script>yt.setConfig({"PLAYER_VARS":{"embedded_player_response":${JSON.stringify(embedded)}}});</script>`;
    const parsed = parseEmbedPageHtml(html);
    expect(parsed?.title).toBe("Embedded Title");
    expect(parsed?.lengthSeconds).toBe(95);
    expect(parsed?.duration).toBe("PT1M35S");
  });
});

describe("metadata placeholders, normalization, and diagnostics", () => {
  it("treats [Unavailable Video] and [Unavailable] as placeholders", () => {
    expect(hasTitle({ title: "[Unavailable Video]" })).toBe(false);
    expect(hasChannel({ channel: "[Unavailable]" })).toBe(false);
    expect(hasTitle({ title: "Real Title" })).toBe(true);
    expect(hasChannel({ channel: "Real Channel" })).toBe(true);
    expect(hasTitle({ title: "Deleted Scenes from Breaking Bad" })).toBe(true);
    expect(hasTitle({ title: "Private Jet Tour" })).toBe(true);
    expect(hasTitle({ title: "Unavailable (Official Video)" })).toBe(true);
  });

  it("does not misclassify real titles starting with Deleted/Private/Unavailable", () => {
    const meta = normalizeVideoMeta(
      {
        videoId: "dQw4w9WgXcQ",
        title: "Deleted Scenes Compilation",
        channel: "Movie Clips",
        durationSeconds: 180,
        isUnavailable: true,
        unavailableReason: "fetch_failed",
      },
      "dQw4w9WgXcQ"
    );
    expect(meta.isUnavailable).toBe(false);
    expect(meta.unavailableReason).toBeUndefined();
  });

  it("clears stale unavailableReason when real metadata is normalized", () => {
    const healed = normalizeVideoMeta(
      {
        videoId: "dQw4w9WgXcQ",
        title: "Real Video",
        channel: "Real Channel",
        durationSeconds: 212,
        isUnavailable: true,
        unavailableReason: "fetch_failed",
        statusDetail: "Old error",
      },
      "dQw4w9WgXcQ"
    );
    expect(healed.isUnavailable).toBe(false);
    expect(healed.unavailableReason).toBeUndefined();
    expect(healed.statusDetail).toBeUndefined();
  });

  it("preserves unavailableReason and maps restricted videos to the restricted queue filter", () => {
    const meta = normalizeVideoMeta(
      {
        videoId: "dQw4w9WgXcQ",
        title: "",
        channel: "",
        unavailableReason: "age_restricted",
        statusDetail: "Sign in to confirm your age",
      },
      "dQw4w9WgXcQ"
    );
    expect(meta.unavailableReason).toBe("age_restricted");
    expect(meta.statusDetail).toBe("Sign in to confirm your age");
    expect(unavailableReason(meta)).toBe("restricted");

    const info = formatUnavailableInfo(meta);
    expect(info?.badge).toBe("Age-restricted");
    expect(info?.isConfirmedGone).toBe(false);
  });
});
