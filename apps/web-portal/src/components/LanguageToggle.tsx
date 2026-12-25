"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { usePreferences } from "@/components/PreferencesProvider";
import { SUPPORTED_LOCALES, type LocaleCode } from "@/lib/i18n";

/**
 * Compact footer language selector placed next to ThemeToggle.
 * Mirrors LabTurns's LanguageToggle popover design and persists the user's choice
 * in the `iypm_locale` cookie while updating all portal copy immediately.
 */
export function LanguageToggle() {
  const { locale, setLocale, messages } = usePreferences();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const current = SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0];
  const c = messages.controls;

  useEffect(() => {
    if (!open) return;
    const onEvent = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key === "Escape") {
          setOpen(false);
          triggerRef.current?.focus();
        }
        return;
      }
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", onEvent);
    document.addEventListener("keydown", onEvent);
    return () => {
      document.removeEventListener("click", onEvent);
      document.removeEventListener("keydown", onEvent);
    };
  }, [open]);

  const selectLocale = (next: LocaleCode) => {
    setLocale(next);
    setOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        data-testid="language-toggle-button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="menu"
        aria-label={`${c.languageAriaPrefix}: ${current.nativeLabel}`}
        title={`${c.languageAriaPrefix}: ${current.nativeLabel}`}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 sm:h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface-muted px-2.5 sm:px-2 text-xs font-semibold text-fg transition-colors hover:border-accent-ink/60 hover:text-accent-ink"
      >
        <svg
          width={14}
          height={14}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-3.5 w-3.5 text-muted-ink"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
        <span className="tracking-wide">{current.short}</span>
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          data-testid="language-menu"
          className="absolute end-0 bottom-full z-40 mb-1.5 w-48 max-w-[calc(100vw-2rem)] rounded-xl border border-line-strong bg-surface p-1.5 text-start shadow-xl"
        >
          <p className="text-muted-ink px-2.5 pb-1 pt-0.5 text-[11px] font-semibold uppercase tracking-wider">
            {c.languageHeading}
          </p>
          {SUPPORTED_LOCALES.map((opt) => {
            const active = opt.code === locale;
            return (
              <button
                key={opt.code}
                type="button"
                role="menuitemradio"
                data-testid={`language-option-${opt.code}`}
                aria-checked={active}
                onClick={() => selectLocale(opt.code)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active ? "bg-accent-soft text-accent-ink" : "text-fg hover:bg-surface-muted"
                }`}
              >
                <span>
                  {opt.nativeLabel}{" "}
                  <span className="text-muted-ink font-normal">({opt.short})</span>
                </span>
                {active && <span aria-hidden="true">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
