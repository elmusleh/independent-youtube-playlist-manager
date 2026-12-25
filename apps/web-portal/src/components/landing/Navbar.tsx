"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePreferences } from "@/components/PreferencesProvider";

export function Navbar() {
  const { messages } = usePreferences();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 15);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 ${
        scrolled
          ? "bg-surface/95 backdrop-blur-xl border-b border-line shadow-sm py-2.5"
          : "bg-transparent py-3.5"
      }`}
      style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 group cursor-pointer touch-target-44"
          aria-label={messages.navbar.homeAriaLabel}
        >
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl overflow-hidden shadow-sm flex items-center justify-center flex-shrink-0 bg-surface border border-line group-hover:scale-105 transition-transform duration-200">
            <Image
              src="/logo.webp"
              alt={messages.hero.logoAlt}
              width={28}
              height={28}
              priority
              unoptimized
              className="object-contain"
            />
          </div>
          <span className="font-bold text-xs tracking-tight text-fg group-hover:text-accent-ink transition-colors sm:hidden">
            IYPM
          </span>
          <span className="font-bold text-xs sm:text-sm md:text-base tracking-tight text-fg group-hover:text-accent-ink transition-colors hidden sm:inline">
            {messages.hero.headline}
          </span>
        </Link>
      </div>
    </header>
  );
}
