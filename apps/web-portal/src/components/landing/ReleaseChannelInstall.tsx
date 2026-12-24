"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { FlaskConical, ShieldCheck, ExternalLink, Bug } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REPO_RELEASES_URL, type ReleaseChannelsSummary } from "@/lib/releases";

type Channel = "stable" | "beta";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/dapjjdcnolpmfcnobilphjfpkmmokgid";
const FIREFOX_AMO_URL = "https://addons.mozilla.org/en-US/firefox/addon/iypm/";
const BUG_REPORT_URL =
  "https://github.com/elmusleh/independent-youtube-playlist-manager/issues/new?template=bug_report.yml";

interface ReleaseChannelInstallProps {
  edgeStoreUrl: string;
}

export function ReleaseChannelInstall({ edgeStoreUrl }: ReleaseChannelInstallProps) {
  const [channel, setChannel] = useState<Channel>("stable");
  const [releases, setReleases] = useState<ReleaseChannelsSummary | null>(null);

  useEffect(() => {
    fetch("/api/releases")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ReleaseChannelsSummary | null) => {
        if (data?.stable) setReleases(data);
      })
      .catch(() => {});
  }, []);

  const isBeta = channel === "beta";
  const stableTag = releases?.stable.tag || "v1.3.0";
  const betaTag = releases?.beta.tag || "Beta";
  const betaFirefoxUrl =
    releases?.beta.firefoxXpiUrl ||
    releases?.beta.firefoxZipUrl ||
    releases?.beta.releaseUrl ||
    REPO_RELEASES_URL;
  const hasSignedXpi = Boolean(releases?.beta.firefoxXpiUrl);
  const betaChromeUrl =
    releases?.beta.chromeZipUrl || releases?.beta.releaseUrl || REPO_RELEASES_URL;
  const betaEdgeUrl = releases?.beta.edgeZipUrl || releases?.beta.releaseUrl || REPO_RELEASES_URL;

  const btnClass =
    "group w-full sm:w-auto btn-responsive-lg font-semibold bg-white border-zinc-200 hover:bg-red-600 hover:border-red-600 hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-600/25 active:translate-y-0 text-zinc-900 touch-target-44 whitespace-nowrap";

  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-3 pt-responsive">
      {/* Stable vs. Beta Channel Switch */}
      <div
        role="tablist"
        aria-label="Extension release channel"
        className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 p-1 rounded-2xl sm:rounded-full border border-zinc-200 bg-white/90 shadow-sm backdrop-blur-sm"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isBeta}
          data-testid="channel-stable-tab"
          onClick={() => setChannel("stable")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            !isBeta ? "bg-zinc-900 text-white shadow-sm" : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Stable</span>
          <span className={`font-mono text-[11px] ${!isBeta ? "text-zinc-300" : "text-zinc-400"}`}>
            {stableTag}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isBeta}
          data-testid="channel-beta-tab"
          onClick={() => setChannel("beta")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
            isBeta ? "bg-amber-600 text-white shadow-sm" : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          <FlaskConical className="h-3.5 w-3.5" />
          <span>Beta / Nightly</span>
          <span className={`font-mono text-[11px] ${isBeta ? "text-amber-100" : "text-zinc-400"}`}>
            {betaTag}
          </span>
        </button>
      </div>

      {/* Browser Install Buttons */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-center justify-center gap-responsive w-full">
        {!isBeta ? (
          <>
            <Button
              variant="outline"
              size="lg"
              className={btnClass}
              onClick={() => window.open(CHROME_STORE_URL, "_blank", "noopener,noreferrer")}
            >
              <Image
                src="/chrome.svg"
                alt="Chrome Logo"
                width={18}
                height={18}
                className="mr-2.5 flex-shrink-0"
              />
              Add to Chrome
            </Button>
            <Button
              variant="outline"
              size="lg"
              className={btnClass}
              onClick={() => window.open(FIREFOX_AMO_URL, "_blank", "noopener,noreferrer")}
            >
              <Image
                src="/firefox.svg"
                alt="Firefox Logo"
                width={18}
                height={18}
                className="mr-2.5 flex-shrink-0"
              />
              <span className="flex flex-col items-start leading-none">
                <span>Add to Firefox</span>
                <span className="mt-1 text-xs font-normal text-zinc-500 transition-colors group-hover:text-red-100">
                  Desktop &amp; Android
                </span>
              </span>
            </Button>
            {edgeStoreUrl && (
              <Button
                variant="outline"
                size="lg"
                data-testid="edge-install-button"
                className={btnClass}
                onClick={() => window.open(edgeStoreUrl, "_blank", "noopener,noreferrer")}
              >
                <Image
                  src="/edge.svg"
                  alt="Microsoft Edge logo"
                  width={18}
                  height={18}
                  className="mr-2.5 flex-shrink-0"
                />
                <span>Add to Edge</span>
              </Button>
            )}
          </>
        ) : (
          <>
            <Button
              variant="outline"
              size="lg"
              data-testid="beta-firefox-button"
              className={btnClass}
              onClick={() => window.open(betaFirefoxUrl, "_blank", "noopener,noreferrer")}
            >
              <Image
                src="/firefox.svg"
                alt="Firefox Logo"
                width={18}
                height={18}
                className="mr-2.5 flex-shrink-0"
              />
              <span className="flex flex-col items-start leading-none">
                <span>{hasSignedXpi ? "Install Firefox Beta (.xpi)" : "Firefox Beta"}</span>
                <span className="mt-1 text-xs font-normal text-zinc-500 transition-colors group-hover:text-red-100">
                  {hasSignedXpi ? "Unlisted · Side-by-side" : "Pre-release package"}
                </span>
              </span>
            </Button>
            <Button
              variant="outline"
              size="lg"
              data-testid="beta-chrome-button"
              className={btnClass}
              onClick={() => window.open(betaChromeUrl, "_blank", "noopener,noreferrer")}
            >
              <Image
                src="/chrome.svg"
                alt="Chrome Logo"
                width={18}
                height={18}
                className="mr-2.5 flex-shrink-0"
              />
              <span className="flex flex-col items-start leading-none">
                <span>Chrome Beta (.zip)</span>
                <span className="mt-1 text-xs font-normal text-zinc-500 transition-colors group-hover:text-red-100">
                  Load unpacked
                </span>
              </span>
            </Button>
            <Button
              variant="outline"
              size="lg"
              data-testid="beta-edge-button"
              className={btnClass}
              onClick={() => window.open(betaEdgeUrl, "_blank", "noopener,noreferrer")}
            >
              <Image
                src="/edge.svg"
                alt="Microsoft Edge logo"
                width={18}
                height={18}
                className="mr-2.5 flex-shrink-0"
              />
              <span className="flex flex-col items-start leading-none">
                <span>Edge Beta (.zip)</span>
                <span className="mt-1 text-xs font-normal text-zinc-500 transition-colors group-hover:text-red-100">
                  Load unpacked
                </span>
              </span>
            </Button>
          </>
        )}
      </div>

      {/* Beta Testing Guidance */}
      {isBeta && (
        <div
          data-testid="beta-channel-notice"
          className="w-full rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-left text-xs text-amber-950 space-y-1.5"
        >
          <p className="font-semibold">
            Pre-release testing channel ({betaTag}) — built from <code>next</code>
          </p>
          <p className="text-amber-900/90 leading-relaxed">
            <strong>Firefox:</strong> Installs side-by-side under a separate Beta ID without
            touching your Stable playlists. <strong>Chrome / Edge:</strong> Unzip and load via{" "}
            <code>chrome://extensions</code> → Developer mode → Load unpacked.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={releases?.beta.releaseUrl || REPO_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amber-900 underline hover:text-red-700"
            >
              <ExternalLink className="h-3 w-3" />
              Release notes &amp; assets
            </a>
            <a
              href={BUG_REPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amber-900 underline hover:text-red-700"
            >
              <Bug className="h-3 w-3" />
              Report a beta bug
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
