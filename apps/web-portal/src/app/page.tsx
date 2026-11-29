"use client";

import React, { useState, useEffect } from "react";
import { Footer } from "@/components/landing/Footer";
import { Button } from "@/components/ui/button";
import { Sparkles, Star } from "lucide-react";
import Image from "next/image";
import { headline, subheadline } from "@/components/landing/copy";

export default function Home() {
  const [stars, setStars] = useState<number | null>(null);
  const edgeStoreUrl =
    process.env.NEXT_PUBLIC_EDGE_STORE_URL ||
    "https://microsoftedge.microsoft.com/addons/detail/independent-youtube-playl/ncmipojoamaoacinccopmdkflgocghno";

  useEffect(() => {
    fetch("https://api.github.com/repos/elmusleh/independent-youtube-playlist-manager")
      .then((res) => res.json())
      .then((data) => {
        if (data && typeof data.stargazers_count === "number") {
          setStars(data.stargazers_count);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-dvh flex flex-col bg-mesh-light text-zinc-900 w-full selection:bg-red-500/10 selection:text-red-900">
      {/* Main View */}
      <main className="flex-1 min-h-0 w-full flex flex-col">
        <div className="flex flex-col items-center justify-center flex-1 min-h-0 w-full text-center space-y-responsive animate-in fade-in duration-500 relative">
          {/* Background Accent Glows */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] sm:w-[500px] h-[280px] sm:h-[400px] bg-red-500/5 blur-[100px] rounded-full pointer-events-none -z-10 animate-float slow" />

          {/* Official Logo */}
          <div className="h-14 w-14 sm:h-20 sm:w-20 rounded-2xl overflow-hidden shadow-md flex items-center justify-center border border-zinc-200 bg-white group hover:scale-105 transition-transform duration-300">
            <Image
              src="/logo.webp"
              alt="Independent YouTube Playlist Manager logo"
              width={56}
              height={56}
              priority
              unoptimized
              className="object-contain"
            />
          </div>

          {/* Top Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/20 bg-red-500/5 text-red-600 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Browser Extension</span>
          </div>

          {/* Headline */}
          <div className="space-y-responsive">
            <h1 className="text-responsive-3xl font-extrabold tracking-tight text-zinc-950 leading-tight">
              {headline}
            </h1>
            <p className="text-zinc-600 text-responsive-sm max-w-xl mx-auto leading-relaxed">
              {subheadline}
            </p>
          </div>

          {/* Install Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-responsive w-full max-w-xl mx-auto pt-responsive">
            <Button
              variant="outline"
              size="lg"
              className="w-full sm:w-auto btn-responsive-lg font-semibold bg-white border-zinc-200 hover:bg-red-600 hover:border-red-600 hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-600/25 active:translate-y-0 text-zinc-900 touch-target-44 whitespace-nowrap"
              onClick={() =>
                window.open(
                  "https://chromewebstore.google.com/detail/dapjjdcnolpmfcnobilphjfpkmmokgid",
                  "_blank"
                )
              }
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
              className="group w-full sm:w-auto btn-responsive-lg font-semibold bg-white border-zinc-200 hover:bg-red-600 hover:border-red-600 hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-600/25 active:translate-y-0 text-zinc-900 touch-target-44 whitespace-nowrap"
              onClick={() =>
                window.open("https://addons.mozilla.org/en-US/firefox/addon/iypm/", "_blank")
              }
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
                  Desktop & Android
                </span>
              </span>
            </Button>
            {edgeStoreUrl && (
              <Button
                variant="outline"
                size="lg"
                data-testid="edge-install-button"
                className="group w-full sm:w-auto btn-responsive-lg font-semibold bg-white border-zinc-200 hover:bg-red-600 hover:border-red-600 hover:text-white hover:-translate-y-0.5 hover:shadow-lg hover:shadow-red-600/25 active:translate-y-0 text-zinc-900 touch-target-44 whitespace-nowrap"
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
          </div>

          {/* GitHub Source Button */}
          <div className="w-full max-w-xl mx-auto flex justify-center mt-responsive">
            <button
              className="inline-flex items-center justify-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border-none bg-zinc-900/80 backdrop-blur-lg shadow-xl rounded-xl w-full sm:w-auto btn-responsive-lg font-semibold text-white touch-target-44 whitespace-nowrap gap-3 hover:bg-zinc-900 hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-zinc-900/25 active:translate-y-0 active:scale-[0.98]"
              onClick={() =>
                window.open(
                  "https://github.com/elmusleh/independent-youtube-playlist-manager",
                  "_blank"
                )
              }
            >
              <svg className="h-5 w-5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"></path>
              </svg>
              View Source
              <span className="text-zinc-400 select-none">|</span>
              <Star className="h-4 w-4 fill-amber-400 text-amber-500 flex-shrink-0" />
              <span className="ml-1 px-2 py-0.5 rounded bg-zinc-800/50 border border-zinc-700/50 text-xs text-zinc-300 font-mono font-bold">
                {stars ?? 0}
              </span>
            </button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
