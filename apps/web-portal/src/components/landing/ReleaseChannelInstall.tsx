"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronDown, ExternalLink, FlaskConical, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REPO_RELEASES_URL, type ReleaseChannelsSummary } from "@/lib/releases";

type Channel = "stable" | "beta";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/dapjjdcnolpmfcnobilphjfpkmmokgid";
const FIREFOX_AMO_URL = "https://addons.mozilla.org/en-US/firefox/addon/iypm/";

interface ReleaseChannelInstallProps {
  edgeStoreUrl: string;
}

export function ReleaseChannelInstall({ edgeStoreUrl }: ReleaseChannelInstallProps) {
  const [channel, setChannel] = useState<Channel>("stable");
  const [showBetaHelp, setShowBetaHelp] = useState(false);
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
  const activeTag = isBeta ? betaTag : stableTag;
  const activeReleaseUrl = isBeta
    ? releases?.beta.releaseUrl || REPO_RELEASES_URL
    : releases?.stable.releaseUrl || `${REPO_RELEASES_URL}/latest`;

  const hasSignedXpi = Boolean(releases?.beta.firefoxXpiUrl);
  const betaFirefoxUrl =
    releases?.beta.firefoxXpiUrl ||
    releases?.beta.firefoxZipUrl ||
    releases?.beta.releaseUrl ||
    REPO_RELEASES_URL;
  const betaChromeUrl =
    releases?.beta.chromeZipUrl || releases?.beta.releaseUrl || REPO_RELEASES_URL;
  const betaEdgeUrl = releases?.beta.edgeZipUrl || releases?.beta.releaseUrl || REPO_RELEASES_URL;

  const btnClass =
    "group w-full sm:w-auto h-12 sm:h-14 px-5 sm:px-6 text-sm sm:text-base font-semibold bg-white border-zinc-200 hover:bg-red-600 hover:border-red-600 hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-600/25 active:translate-y-0 text-zinc-900 touch-target-44 whitespace-nowrap";

  return (
    <div className="w-full max-w-4xl mx-auto px-4 flex flex-col items-center gap-3.5 pt-responsive">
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
          onClick={() => {
            setChannel("stable");
            setShowBetaHelp(false);
          }}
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
            isBeta ? "bg-red-600 text-white shadow-sm" : "text-zinc-600 hover:text-zinc-900"
          }`}
        >
          <FlaskConical className="h-3.5 w-3.5" />
          <span>Beta</span>
          <span className={`font-mono text-[11px] ${isBeta ? "text-red-100" : "text-zinc-400"}`}>
            {betaTag}
          </span>
        </button>
      </div>

      {/* Browser Install Buttons (single row on desktop/tablet, stacked on phone) */}
      <div
        data-testid="browser-install-row"
        className="flex flex-col sm:flex-row sm:flex-wrap md:flex-nowrap items-center justify-center gap-3 sm:gap-4 w-full"
      >
        {!isBeta ? (
          <>
            <Button
              variant="outline"
              size="lg"
              data-testid="chrome-install-button"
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
              data-testid="firefox-install-button"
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
                <span>Chrome Beta</span>
                <span className="mt-1 text-xs font-normal text-zinc-500 transition-colors group-hover:text-red-100">
                  ZIP · Load unpacked
                </span>
              </span>
            </Button>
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
                <span>Firefox Beta</span>
                <span className="mt-1 text-xs font-normal text-zinc-500 transition-colors group-hover:text-red-100">
                  {hasSignedXpi ? "Signed .xpi · Side-by-side" : "Pre-release package"}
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
                <span>Edge Beta</span>
                <span className="mt-1 text-xs font-normal text-zinc-500 transition-colors group-hover:text-red-100">
                  ZIP · Load unpacked
                </span>
              </span>
            </Button>
          </>
        )}
      </div>

      {/* Shared Release Notes Line + Optional Beta Install Guide Toggle */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-zinc-500">
        <a
          href={activeReleaseUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="channel-release-notes-link"
          className="inline-flex items-center gap-1 font-medium text-zinc-600 hover:text-red-600 transition-colors"
        >
          <span>{activeTag} release notes</span>
          <ExternalLink className="h-3 w-3" />
        </a>

        {isBeta && (
          <>
            <span aria-hidden="true" className="text-zinc-300">
              ·
            </span>
            <button
              type="button"
              data-testid="beta-install-guide-toggle"
              aria-expanded={showBetaHelp}
              onClick={() => setShowBetaHelp((prev) => !prev)}
              className="inline-flex items-center gap-1 font-medium text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer"
            >
              <span>How to install Beta</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  showBetaHelp ? "rotate-180" : ""
                }`}
              />
            </button>
          </>
        )}
      </div>

      {/* Expandable Per-Browser Beta Install Instructions */}
      {isBeta && showBetaHelp && (
        <ul
          data-testid="beta-install-guide"
          className="w-full max-w-2xl rounded-xl border border-zinc-200/90 bg-white/90 backdrop-blur-sm shadow-sm px-4 py-3 text-left text-xs text-zinc-700 divide-y divide-zinc-100"
        >
          <li className="flex items-start gap-2.5 py-2 first:pt-0">
            <Image
              src="/firefox.svg"
              alt=""
              width={15}
              height={15}
              className="mt-0.5 flex-shrink-0"
            />
            <span>
              <strong className="text-zinc-900">Firefox Desktop:</strong> Click{" "}
              <strong className="text-zinc-900">Firefox Beta</strong> above to install the signed{" "}
              <code className="text-[11px] bg-zinc-100 px-1 py-0.5 rounded">.xpi</code> side-by-side
              with Stable. Updates arrive automatically.
            </span>
          </li>
          <li className="flex items-start gap-2.5 py-2">
            <Image
              src="/firefox.svg"
              alt=""
              width={15}
              height={15}
              className="mt-0.5 flex-shrink-0"
            />
            <span>
              <strong className="text-zinc-900">Firefox Android:</strong> Download the{" "}
              <code className="text-[11px] bg-zinc-100 px-1 py-0.5 rounded">.xpi</code> file, then
              open Firefox Settings, choose{" "}
              <strong className="text-zinc-900">Install extension from file</strong>, and pick the
              downloaded file.
            </span>
          </li>
          <li className="flex items-start gap-2.5 py-2 last:pb-0">
            <span className="inline-flex items-center gap-1 mt-0.5 flex-shrink-0">
              <Image src="/chrome.svg" alt="" width={14} height={14} />
              <Image src="/edge.svg" alt="" width={14} height={14} />
            </span>
            <span>
              <strong className="text-zinc-900">Chrome &amp; Edge:</strong> Unzip the{" "}
              <code className="text-[11px] bg-zinc-100 px-1 py-0.5 rounded">.zip</code>, open{" "}
              <code className="text-[11px] bg-zinc-100 px-1 py-0.5 rounded">
                chrome://extensions
              </code>{" "}
              or{" "}
              <code className="text-[11px] bg-zinc-100 px-1 py-0.5 rounded">edge://extensions</code>
              , enable Developer mode, and click{" "}
              <strong className="text-zinc-900">Load unpacked</strong>.
            </span>
          </li>
        </ul>
      )}
    </div>
  );
}
