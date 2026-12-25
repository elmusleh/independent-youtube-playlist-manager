import { NextResponse } from "next/server";
import {
  fetchGitHubReleases,
  FIREFOX_BETA_GECKO_ID,
  getLastKnownReleases,
  noStoreHeaders,
  pickLatestSignedFirefoxBeta,
  releaseCacheHeaders,
} from "@/lib/releases";

export const dynamic = "force-dynamic";

/**
 * Mozilla Firefox self-hosted `updates.json` manifest for unlisted Beta `.xpi`
 * auto-updates. Configured via `browser_specific_settings.gecko.update_url`.
 */
export async function GET() {
  try {
    const data = await fetchGitHubReleases();
    if (data) {
      const latestBeta = pickLatestSignedFirefoxBeta(data);
      return NextResponse.json(
        {
          addons: {
            [FIREFOX_BETA_GECKO_ID]: {
              updates: latestBeta ? [latestBeta] : [],
            },
          },
        },
        { headers: releaseCacheHeaders() }
      );
    }
  } catch {
    /* fall through to last-known-good or transient 503 below */
  }

  const cached = getLastKnownReleases();
  if (cached) {
    const latestBeta = pickLatestSignedFirefoxBeta(cached);
    return NextResponse.json(
      {
        addons: {
          [FIREFOX_BETA_GECKO_ID]: {
            updates: latestBeta ? [latestBeta] : [],
          },
        },
      },
      { headers: noStoreHeaders() }
    );
  }

  return NextResponse.json(
    {
      addons: {
        [FIREFOX_BETA_GECKO_ID]: {
          updates: [],
        },
      },
    },
    { status: 503, headers: noStoreHeaders() }
  );
}
