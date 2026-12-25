import { NextResponse } from "next/server";
import { fetchGitHubReleases, fetchGitHubStars, summarizeReleaseChannels } from "@/lib/releases";

export const revalidate = 300;

export async function GET() {
  try {
    const [data, stars] = await Promise.all([
      fetchGitHubReleases().catch(() => null),
      fetchGitHubStars().catch(() => null),
    ]);

    if (!data) {
      return NextResponse.json(summarizeReleaseChannels([], stars), {
        headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" },
      });
    }

    return NextResponse.json(summarizeReleaseChannels(data, stars), {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch {
    return NextResponse.json(summarizeReleaseChannels([]), {
      headers: { "Cache-Control": "public, s-maxage=60" },
    });
  }
}
