"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronDown, ExternalLink, FlaskConical, ShieldCheck } from "lucide-react";
import { usePreferences } from "@/components/PreferencesProvider";
import { Button } from "@/components/ui/button";
import {
  FALLBACK_STABLE_TAG,
  REPO_RELEASES_URL,
  type ReleaseChannelsSummary,
} from "@/lib/releases";

type Channel = "stable" | "beta";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/dapjjdcnolpmfcnobilphjfpkmmokgid";
const FIREFOX_AMO_URL = "https://addons.mozilla.org/en-US/firefox/addon/iypm/";

interface ReleaseChannelInstallProps {
  edgeStoreUrl: string;
  /** Optional pre-fetched summary from parent so the page makes a single /api/releases request. */
  releases?: ReleaseChannelsSummary | null;
}

export function ReleaseChannelInstall({
  edgeStoreUrl,
  releases: providedReleases,
}: ReleaseChannelInstallProps) {
  const { messages } = usePreferences();
  const [channel, setChannel] = useState<Channel>("stable");
  const [showBetaHelp, setShowBetaHelp] = useState(false);
  const [fetchedReleases, setFetchedReleases] = useState<ReleaseChannelsSummary | null>(null);
  const releases = providedReleases !== undefined ? providedReleases : fetchedReleases;

  useEffect(() => {
    if (providedReleases !== undefined) return;
    fetch("/api/releases")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ReleaseChannelsSummary | null) => {
        if (data?.stable) setFetchedReleases(data);
      })
      .catch(() => {});
  }, [providedReleases]);

  const hasActiveBeta = Boolean(releases?.hasActiveBeta);
  const isBeta = hasActiveBeta && channel === "beta";
  const stableTag = releases?.stable.tag || FALLBACK_STABLE_TAG;
  const betaTag = releases?.beta.tag || messages.channels.betaTagFallback;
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
    "group w-full sm:w-auto h-12 sm:h-14 px-5 sm:px-6 text-sm sm:text-base font-semibold bg-surface border-line hover:bg-red-600 hover:border-red-600 hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-600/25 active:translate-y-0 text-fg touch-target-44 whitespace-nowrap";

  const guide = messages.betaGuide;

  return (
    <div className="w-full max-w-4xl mx-auto px-4 flex flex-col items-center gap-3.5 pt-responsive">
      {/* Stable vs. Beta Channel Switch (shown only when an active beta is ahead of stable) */}
      {hasActiveBeta && (
        <div
          role="tablist"
          aria-label={messages.channels.tablistLabel}
          className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 p-1 rounded-2xl sm:rounded-full border border-line bg-surface/90 shadow-sm backdrop-blur-sm"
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
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
              !isBeta
                ? "bg-zinc-900 text-white dark:bg-zinc-800 dark:text-zinc-100 dark:ring-1 dark:ring-zinc-600/80 shadow-sm"
                : "text-muted-ink hover:text-fg"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>{messages.channels.stable}</span>
            <span
              dir="ltr"
              className={`font-mono text-[10px] sm:text-[11px] ${
                !isBeta ? "text-zinc-300 dark:text-zinc-400" : "text-muted-ink/80"
              }`}
            >
              {stableTag}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isBeta}
            data-testid="channel-beta-tab"
            onClick={() => setChannel("beta")}
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition-all cursor-pointer ${
              isBeta
                ? "bg-red-600 text-white dark:bg-red-500/20 dark:text-red-300 dark:ring-1 dark:ring-red-400/40 shadow-sm"
                : "text-muted-ink hover:text-fg"
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            <span>{messages.channels.beta}</span>
            <span
              dir="ltr"
              className={`font-mono text-[10px] sm:text-[11px] ${
                isBeta ? "text-red-100 dark:text-red-300/80" : "text-muted-ink/80"
              }`}
            >
              {betaTag}
            </span>
          </button>
        </div>
      )}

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
                className="me-2.5 flex-shrink-0"
              />
              {messages.install.chrome}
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
                className="me-2.5 flex-shrink-0"
              />
              <span className="flex flex-col items-start leading-none">
                <span>{messages.install.firefox}</span>
                <span className="mt-1 text-xs font-normal text-muted-ink transition-colors group-hover:text-red-100">
                  {messages.install.firefoxSub}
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
                  className="me-2.5 flex-shrink-0"
                />
                <span>{messages.install.edge}</span>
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
                className="me-2.5 flex-shrink-0"
              />
              <span className="flex flex-col items-start leading-none">
                <span>{messages.install.betaChrome}</span>
                <span className="mt-1 text-xs font-normal text-muted-ink transition-colors group-hover:text-red-100">
                  {messages.install.zipLoadUnpacked}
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
                className="me-2.5 flex-shrink-0"
              />
              <span className="flex flex-col items-start leading-none">
                <span>{messages.install.betaFirefox}</span>
                <span className="mt-1 text-xs font-normal text-muted-ink transition-colors group-hover:text-red-100">
                  {hasSignedXpi
                    ? messages.install.signedXpiSideBySide
                    : messages.install.preReleasePackage}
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
                className="me-2.5 flex-shrink-0"
              />
              <span className="flex flex-col items-start leading-none">
                <span>{messages.install.betaEdge}</span>
                <span className="mt-1 text-xs font-normal text-muted-ink transition-colors group-hover:text-red-100">
                  {messages.install.zipLoadUnpacked}
                </span>
              </span>
            </Button>
          </>
        )}
      </div>

      {/* Shared Release Notes Line + Optional Beta Install Guide Toggle */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-ink">
        <a
          href={activeReleaseUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="channel-release-notes-link"
          className="inline-flex items-center gap-1 font-medium text-muted-ink hover:text-accent-ink transition-colors"
        >
          <span>
            {messages.install.releaseNotesTemplate.split("{tag}").map((part, idx, arr) => (
              <React.Fragment key={idx}>
                {part}
                {idx < arr.length - 1 && <bdi dir="ltr">{activeTag}</bdi>}
              </React.Fragment>
            ))}
          </span>
          <ExternalLink className="h-3 w-3" />
        </a>

        {isBeta && (
          <>
            <span aria-hidden="true" className="text-line-strong">
              ·
            </span>
            <button
              type="button"
              data-testid="beta-install-guide-toggle"
              aria-expanded={showBetaHelp}
              onClick={() => setShowBetaHelp((prev) => !prev)}
              className="inline-flex items-center gap-1 font-medium text-muted-ink hover:text-fg transition-colors cursor-pointer"
            >
              <span>{messages.install.howToInstallBeta}</span>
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
          className="w-full max-w-2xl rounded-xl border border-line bg-surface/95 backdrop-blur-sm shadow-sm px-4 py-3 text-start text-xs text-muted-ink divide-y divide-line"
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
              <strong className="text-fg">{guide.firefoxDesktopLabel}</strong>{" "}
              {guide.firefoxDesktopBefore}{" "}
              <strong className="text-fg">{messages.install.betaFirefox}</strong>{" "}
              {guide.firefoxDesktopMiddle}{" "}
              <code
                dir="ltr"
                className="text-[11px] bg-surface-muted border border-line/70 text-fg px-1 py-0.5 rounded"
              >
                .xpi
              </code>{" "}
              {guide.firefoxDesktopAfter}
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
              <strong className="text-fg">{guide.firefoxAndroidLabel}</strong>{" "}
              {guide.firefoxAndroidBefore}{" "}
              <code
                dir="ltr"
                className="text-[11px] bg-surface-muted border border-line/70 text-fg px-1 py-0.5 rounded"
              >
                .xpi
              </code>{" "}
              {guide.firefoxAndroidMiddle}{" "}
              <strong className="text-fg">{guide.firefoxAndroidMenu}</strong>
              {guide.firefoxAndroidAfter}
            </span>
          </li>
          <li className="flex items-start gap-2.5 py-2 last:pb-0">
            <span className="inline-flex items-center gap-1 mt-0.5 flex-shrink-0">
              <Image src="/chrome.svg" alt="" width={14} height={14} />
              <Image src="/edge.svg" alt="" width={14} height={14} />
            </span>
            <span>
              <strong className="text-fg">{guide.chromeEdgeLabel}</strong> {guide.chromeEdgeBefore}{" "}
              <code
                dir="ltr"
                className="text-[11px] bg-surface-muted border border-line/70 text-fg px-1 py-0.5 rounded"
              >
                .zip
              </code>
              {guide.chromeEdgeMiddle}{" "}
              <code
                dir="ltr"
                className="text-[11px] bg-surface-muted border border-line/70 text-fg px-1 py-0.5 rounded"
              >
                chrome://extensions
              </code>{" "}
              {guide.chromeEdgeOr}{" "}
              <code
                dir="ltr"
                className="text-[11px] bg-surface-muted border border-line/70 text-fg px-1 py-0.5 rounded"
              >
                edge://extensions
              </code>
              {guide.chromeEdgeAfter} <strong className="text-fg">{guide.chromeEdgeAction}</strong>.
            </span>
          </li>
        </ul>
      )}
    </div>
  );
}
