"use client";

import React from "react";
import { usePreferences } from "@/components/PreferencesProvider";
import type { ThemeChoice } from "@/lib/theme";

export type { ThemeChoice };

function ThemeIcon({ choice }: { choice: ThemeChoice }) {
  const common = {
    width: 15,
    height: 15,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (choice === "light") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    );
  }
  if (choice === "dark") {
    return (
      <svg {...common}>
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

/**
 * Compact 3-icon theme switcher (Monitor = System, Sun = Light, Moon = Dark) persisted in a cookie
 * so SSR renders the chosen theme immediately with zero flash.
 */
export function ThemeToggle() {
  const { theme, setTheme, messages } = usePreferences();
  const c = messages.controls;

  const options: { value: ThemeChoice; label: string; title: string }[] = [
    { value: "system", label: c.themeSystemLabel, title: c.themeSystemTitle },
    { value: "light", label: c.themeLightLabel, title: c.themeLightTitle },
    { value: "dark", label: c.themeDarkLabel, title: c.themeDarkTitle },
  ];

  return (
    <div
      role="group"
      aria-label={c.themeGroupLabel}
      data-testid="theme-toggle"
      className="inline-flex items-center rounded-lg border border-line-strong bg-surface-muted p-0.5"
    >
      {options.map((opt) => {
        const active = theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            data-testid={`theme-option-${opt.value}`}
            aria-label={opt.label}
            title={opt.title}
            aria-pressed={active}
            onClick={() => setTheme(opt.value)}
            className={`inline-grid h-9 w-9 sm:h-7 sm:w-7 cursor-pointer place-items-center rounded-md transition-colors ${
              active
                ? "border border-accent-ink/50 bg-accent-soft text-accent-ink shadow-[var(--shadow-xs)]"
                : "text-muted-ink hover:text-fg"
            }`}
          >
            <ThemeIcon choice={opt.value} />
          </button>
        );
      })}
    </div>
  );
}
