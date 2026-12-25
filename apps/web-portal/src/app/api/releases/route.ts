import { NextResponse } from "next/server";
import {
  fetchGitHubReleases,
  fetchGitHubStars,
  getLastKnownReleases,
  getLastKnownStars,
  noStoreHeaders,
  releaseCacheHeaders,
  summarizeReleaseChannels,
} from "@/lib/releases";

/**
 * Always evaluate at request time (never prerender at build time, which can
 * bake pre-release GitHub data into an immutable PRERENDER artifact before a
 * release tag is published and cause oscillation on Vercel).
 * Edge caching is handled exclusively by `CDN-Cache-Control` / `Vercel-CDN-Cache-Control`.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [data, stars] = await Promise.all([
      fetchGitHubReleases().catch(() => null),
      fetchGitHubStars().catch(() => null),
    ]);

    const resolvedStars = stars ?? getLastKnownStars();

    if (!data) {
      const cached = getLastKnownReleases();
      return NextResponse.json(summarizeReleaseChannels(cached ?? [], resolvedStars), {
        headers: noStoreHeaders(),
      });
    }

    return NextResponse.json(summarizeReleaseChannels(data, resolvedStars), {
      headers: releaseCacheHeaders(),
    });
  } catch {
    const cached = getLastKnownReleases();
    return NextResponse.json(summarizeReleaseChannels(cached ?? [], getLastKnownStars()), {
      headers: noStoreHeaders(),
    });
  }
}
