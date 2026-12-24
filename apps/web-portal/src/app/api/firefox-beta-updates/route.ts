import { NextResponse } from "next/server";
import {
  FIREFOX_BETA_GECKO_ID,
  summarizeReleaseChannels,
  type GitHubReleaseItem,
} from "@/lib/releases";

export const revalidate = 300;

const GITHUB_RELEASES_API =
  "https://api.github.com/repos/elmusleh/independent-youtube-playlist-manager/releases?per_page=15";

/**
 * Mozilla Firefox self-hosted `updates.json` manifest for unlisted Beta `.xpi`
 * auto-updates. Configured via `browser_specific_settings.gecko.update_url`.
 */
export async function GET() {
  const updates: Array<{ version: string; update_link: string }> = [];

  try {
    const res = await fetch(GITHUB_RELEASES_API, {
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "IYPM-Web-Portal",
      },
      next: { revalidate: 300 },
    });
    if (res.ok) {
      const data = (await res.json()) as GitHubReleaseItem[];
      const summary = summarizeReleaseChannels(data);
      if (summary.beta.numericVersion && summary.beta.firefoxXpiUrl) {
        updates.push({
          version: summary.beta.numericVersion,
          update_link: summary.beta.firefoxXpiUrl,
        });
      }
    }
  } catch {
    /* serve empty updates array if upstream is unreachable */
  }

  return NextResponse.json(
    {
      addons: {
        [FIREFOX_BETA_GECKO_ID]: {
          updates,
        },
      },
    },
    {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    }
  );
}
