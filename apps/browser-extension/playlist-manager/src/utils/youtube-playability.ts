import type { NormalizedVideoMeta, UnavailableReasonKind, Video } from "../types/model.js";

export interface PlayabilityClassification {
  reasonKind?: UnavailableReasonKind;
  isPrivate: boolean;
  isDeleted: boolean;
  isBroken: boolean;
  isUnavailable: boolean;
  /** True only when YouTube authoritatively confirms the video is gone or private. */
  isTerminal: boolean;
  statusDetail?: string;
}

export interface UnavailableDisplayInfo {
  badge: string;
  label: string;
  detail: string;
  /** True when confirmed deleted or private; false when restricted or transient. */
  isConfirmedGone: boolean;
}

/**
 * Classifies YouTube's `playabilityStatus` into structured flags without
 * falsely marking age-restricted, embed-disabled, region-blocked, or
 * bot-challenged videos as permanently private/deleted.
 */
export function classifyPlayability(
  status?: string,
  reason?: string,
  subreason?: string,
  hasUsableDetails = false
): PlayabilityClassification {
  const normStatus = (status || "").trim().toUpperCase();
  const detail = [reason, subreason]
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter(Boolean)
    .join(" — ");
  const text = detail.toLowerCase();

  const base = {
    isPrivate: false,
    isDeleted: false,
    isBroken: false,
    isUnavailable: false,
    isTerminal: false,
  };

  if (!normStatus || normStatus === "OK") return base;

  if (normStatus === "LOGIN_REQUIRED") {
    if (/confirm your age|age[- ]restricted|inappropriate for some users|18\+/i.test(text)) {
      return {
        ...base,
        reasonKind: "age_restricted",
        statusDetail: detail || "Age-restricted video (sign in required)",
      };
    }
    if (/not a bot|confirm you.?re not a bot|sign in to confirm/i.test(text)) {
      return {
        ...base,
        reasonKind: "bot_blocked",
        statusDetail: detail || "YouTube requested bot verification",
      };
    }
    if (/private/i.test(text)) {
      return {
        ...base,
        reasonKind: "private",
        isPrivate: true,
        isTerminal: true,
        statusDetail: detail || "This video is private",
      };
    }
    if (/member|join this channel|sponsor/i.test(text)) {
      return {
        ...base,
        reasonKind: "members_only",
        statusDetail: detail || "Members-only video",
      };
    }
    return {
      ...base,
      reasonKind: "bot_blocked",
      statusDetail: detail || "Sign-in required to check this video",
    };
  }

  if (normStatus === "ERROR") {
    if (/private/i.test(text)) {
      return {
        ...base,
        reasonKind: "private",
        isPrivate: true,
        isTerminal: true,
        statusDetail: detail || "This video is private",
      };
    }
    return {
      ...base,
      reasonKind: "deleted",
      isDeleted: true,
      isTerminal: true,
      statusDetail: detail || "Video unavailable or removed on YouTube",
    };
  }

  if (/embed|other websites|disabled by the video owner/i.test(text)) {
    return {
      ...base,
      reasonKind: "embed_disabled",
      statusDetail: detail || "Embedding disabled by video owner",
    };
  }
  if (/country|region|territory|not available in your/i.test(text)) {
    return {
      ...base,
      reasonKind: "region_blocked",
      statusDetail: detail || "Video unavailable in your region",
    };
  }
  if (/member|join this channel|sponsor/i.test(text)) {
    return {
      ...base,
      reasonKind: "members_only",
      statusDetail: detail || "Members-only video",
    };
  }
  if (hasUsableDetails) {
    return { ...base, statusDetail: detail || undefined };
  }

  return {
    ...base,
    reasonKind: "broken",
    isBroken: true,
    statusDetail: detail || `Unplayable (${normStatus})`,
  };
}

/**
 * Shared human-readable diagnostic formatter for PlaylistVideo and Data Manager.
 */
export function formatUnavailableInfo(
  meta: Partial<NormalizedVideoMeta | Video> | null | undefined
): UnavailableDisplayInfo | null {
  if (!meta) return null;
  const reason = meta.unavailableReason;
  const detail = (meta.statusDetail || "").trim();

  if (reason === "deleted" || meta.isDeleted) {
    return {
      badge: "Deleted",
      label: "Deleted on YouTube",
      detail: detail || "This video was removed or deleted on YouTube.",
      isConfirmedGone: true,
    };
  }
  if (reason === "private" || meta.isPrivate) {
    return {
      badge: "Private",
      label: "Private video",
      detail: detail || "The uploader set this video to private.",
      isConfirmedGone: true,
    };
  }
  if (reason === "age_restricted") {
    return {
      badge: "Age-restricted",
      label: "Age-restricted",
      detail: detail || "YouTube requires sign-in to verify age. Open on YouTube to view and heal.",
      isConfirmedGone: false,
    };
  }
  if (reason === "region_blocked") {
    return {
      badge: "Region-blocked",
      label: "Unavailable in region",
      detail: detail || "This video is restricted in your country/region.",
      isConfirmedGone: false,
    };
  }
  if (reason === "members_only") {
    return {
      badge: "Members-only",
      label: "Members-only",
      detail: detail || "Channel membership is required to view this video.",
      isConfirmedGone: false,
    };
  }
  if (reason === "embed_disabled") {
    return {
      badge: "No embed",
      label: "Embed disabled",
      detail: detail || "Embedding is disabled by the uploader. Retry or open on YouTube.",
      isConfirmedGone: false,
    };
  }
  if (reason === "bot_blocked") {
    return {
      badge: "Rate-limited",
      label: "YouTube bot check",
      detail:
        detail || "YouTube temporarily blocked automated lookup. Retry later or open on YouTube.",
      isConfirmedGone: false,
    };
  }
  if (reason === "fetch_failed") {
    return {
      badge: "Fetch failed",
      label: "Could not fetch",
      detail: detail || "Metadata sources failed or timed out. Retry or open on YouTube.",
      isConfirmedGone: false,
    };
  }
  if (reason === "broken" || meta.isBroken) {
    return {
      badge: "Unplayable",
      label: "Unplayable",
      detail: detail || "YouTube reported this video as unplayable.",
      isConfirmedGone: false,
    };
  }
  if (meta.isUnavailable) {
    return {
      badge: "Unavailable",
      label: "Unavailable",
      detail: detail || "Video metadata could not be found on YouTube.",
      isConfirmedGone: true,
    };
  }
  return null;
}
