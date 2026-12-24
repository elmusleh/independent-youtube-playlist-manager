import { NextResponse } from "next/server";
import { summarizeReleaseChannels, type GitHubReleaseItem } from "@/lib/releases";

export const revalidate = 300;

const GITHUB_RELEASES_API =
  "https://api.github.com/repos/elmusleh/independent-youtube-playlist-manager/releases?per_page=15";

export async function GET() {
  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "IYPM-Web-Portal",
      },
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return NextResponse.json(summarizeReleaseChannels([]), {
        headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=300" },
      });
    }

    const data = (await res.json()) as GitHubReleaseItem[];
    return NextResponse.json(summarizeReleaseChannels(data), {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch {
    return NextResponse.json(summarizeReleaseChannels([]), {
      headers: { "Cache-Control": "public, s-maxage=60" },
    });
  }
}
