import { NextResponse } from "next/server";
import {
  fetchGitHubReleases,
  FIREFOX_BETA_GECKO_ID,
  summarizeReleaseChannels,
} from "@/lib/releases";

export const revalidate = 300;

/**
 * Mozilla Firefox self-hosted `updates.json` manifest for unlisted Beta `.xpi`
 * auto-updates. Configured via `browser_specific_settings.gecko.update_url`.
 */
export async function GET() {
  const updates: Array<{ version: string; update_link: string }> = [];

  try {
    const data = await fetchGitHubReleases();
    if (data) {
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
