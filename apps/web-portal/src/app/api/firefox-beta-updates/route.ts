import { NextResponse } from "next/server";
import {
  fetchGitHubReleases,
  FIREFOX_BETA_GECKO_ID,
  releaseCacheHeaders,
  summarizeReleaseChannels,
} from "@/lib/releases";

export const dynamic = "force-dynamic";

/**
 * Mozilla Firefox self-hosted `updates.json` manifest for unlisted Beta `.xpi`
 * auto-updates. Configured via `browser_specific_settings.gecko.update_url`.
 */
export async function GET() {
  const updates: Array<{ version: string; update_link: string }> = [];
  let fetched = false;

  try {
    const data = await fetchGitHubReleases();
    if (data) {
      fetched = true;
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
      headers: fetched ? releaseCacheHeaders() : releaseCacheHeaders(60, 120),
    }
  );
}
