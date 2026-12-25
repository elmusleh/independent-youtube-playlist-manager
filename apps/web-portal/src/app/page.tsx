"use client";

import React, { useState, useEffect } from "react";
import { Footer } from "@/components/landing/Footer";
import { ReleaseChannelInstall } from "@/components/landing/ReleaseChannelInstall";
import { usePreferences } from "@/components/PreferencesProvider";
import type { ReleaseChannelsSummary } from "@/lib/releases";
import { Sparkles, Star } from "lucide-react";
import Image from "next/image";

export default function Home() {
  const { messages } = usePreferences();
  const [releases, setReleases] = useState<ReleaseChannelsSummary | null>(null);
  const stars = typeof releases?.stars === "number" ? releases.stars : null;
  const edgeStoreUrl =
    process.env.NEXT_PUBLIC_EDGE_STORE_URL ||
    "https://microsoftedge.microsoft.com/addons/detail/independent-youtube-playl/ncmipojoamaoacinccopmdkflgocghno";

  useEffect(() => {
    fetch("/api/releases")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ReleaseChannelsSummary | null) => {
        if (data?.stable) setReleases(data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-dvh flex flex-col bg-mesh-light text-fg w-full selection:bg-red-500/15 selection:text-red-900 dark:selection:text-red-200">
      {/* Main View */}
      <main className="flex-1 min-h-0 w-full flex flex-col overflow-x-clip">
        <div className="flex flex-col items-center justify-center flex-1 min-h-0 w-full text-center space-y-responsive animate-in fade-in duration-500 relative py-6 sm:py-8">
          {/* Background Accent Glows */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] sm:w-[500px] h-[280px] sm:h-[400px] bg-red-500/5 dark:bg-red-500/10 blur-[100px] rounded-full pointer-events-none -z-10 animate-float slow" />

          {/* Official Logo */}
          <div className="h-14 w-14 sm:h-20 sm:w-20 rounded-2xl overflow-hidden shadow-md flex items-center justify-center border border-line bg-surface group hover:scale-105 transition-transform duration-300">
            <Image
              src="/logo.webp"
              alt={messages.hero.logoAlt}
              width={56}
              height={56}
              priority
              unoptimized
              className="object-contain"
            />
          </div>

          {/* Top Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/20 dark:border-red-400/25 bg-red-500/5 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{messages.hero.badge}</span>
          </div>

          {/* Headline */}
          <div className="space-y-responsive">
            <h1 className="text-responsive-3xl font-extrabold tracking-tight text-fg leading-tight">
              {messages.hero.headline}
            </h1>
            <p className="text-muted-ink text-responsive-sm max-w-xl mx-auto leading-relaxed">
              {messages.hero.subheadline}
            </p>
          </div>

          {/* Install Buttons (Stable / Beta Channel Switch) */}
          <ReleaseChannelInstall edgeStoreUrl={edgeStoreUrl} releases={releases} />

          {/* GitHub Source & Star Button */}
          <div className="w-full max-w-xl mx-auto px-4 flex flex-col items-center gap-2 mt-responsive">
            <button
              type="button"
              className="inline-flex items-center justify-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-zinc-800/80 dark:border-zinc-700/80 bg-zinc-900/90 dark:bg-zinc-800/90 backdrop-blur-lg shadow-xl rounded-xl w-full sm:w-auto btn-responsive-lg font-semibold text-white dark:text-zinc-100 touch-target-44 whitespace-nowrap gap-3 hover:bg-zinc-900 dark:hover:bg-zinc-700/90 dark:hover:border-zinc-600 hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-zinc-900/25 dark:hover:shadow-black/50 active:translate-y-0 active:scale-[0.98]"
              onClick={() =>
                window.open(
                  "https://github.com/elmusleh/independent-youtube-playlist-manager",
                  "_blank",
                  "noopener,noreferrer"
                )
              }
            >
              <svg className="h-5 w-5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"></path>
              </svg>
              <span>{messages.github.starButton}</span>
              {stars !== null && (
                <>
                  <span className="text-zinc-500 dark:text-zinc-600 select-none">|</span>
                  <Star className="h-4 w-4 fill-amber-400 text-amber-500 flex-shrink-0" />
                  <span className="ms-1 px-2 py-0.5 rounded bg-zinc-800/60 dark:bg-zinc-900/80 border border-zinc-700/50 dark:border-zinc-700 text-xs text-zinc-200 dark:text-zinc-200 font-mono font-bold">
                    {stars}
                  </span>
                </>
              )}
            </button>
            <p className="text-xs text-muted-ink max-w-md leading-relaxed">
              {messages.github.caption}
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
