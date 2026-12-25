import { NextResponse } from "next/server";
import {
  fetchGitHubReleases,
  fetchGitHubStars,
  releaseCacheHeaders,
  summarizeReleaseChannels,
} from "@/lib/releases";

/**
 * Always evaluate at request time (never prerender at build time, which can
 * bake pre-release GitHub data into an ISR snapshot before a release tag is published).
 * Edge caching is handled by `CDN-Cache-Control`.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [data, stars] = await Promise.all([
      fetchGitHubReleases().catch(() => null),
      fetchGitHubStars().catch(() => null),
    ]);

    if (!data) {
      return NextResponse.json(summarizeReleaseChannels([], stars), {
        headers: releaseCacheHeaders(60, 120),
      });
    }

    return NextResponse.json(summarizeReleaseChannels(data, stars), {
      headers: releaseCacheHeaders(),
    });
  } catch {
    return NextResponse.json(summarizeReleaseChannels([]), {
      headers: releaseCacheHeaders(60, 120),
    });
  }
}
