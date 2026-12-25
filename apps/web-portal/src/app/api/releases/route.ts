import { NextResponse } from "next/server";
import { fetchGitHubReleases, summarizeReleaseChannels } from "@/lib/releases";

export const revalidate = 300;

export async function GET() {
  try {
    const data = await fetchGitHubReleases();

    if (!data) {
      return NextResponse.json(summarizeReleaseChannels([]), {
        headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" },
      });
    }

    return NextResponse.json(summarizeReleaseChannels(data), {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch {
    return NextResponse.json(summarizeReleaseChannels([]), {
      headers: { "Cache-Control": "public, s-maxage=60" },
    });
  }
}
