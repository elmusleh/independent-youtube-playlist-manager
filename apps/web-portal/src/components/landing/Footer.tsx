"use client";

import React from "react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { usePreferences } from "@/components/PreferencesProvider";
import { ThemeToggle } from "@/components/ThemeToggle";

const REPO_BLOB = "https://github.com/elmusleh/independent-youtube-playlist-manager/blob/main";

export function Footer() {
  const { messages } = usePreferences();
  const { links } = messages.footer;

  const footerLinks = [
    { label: links.support, href: `${REPO_BLOB}/docs/SUPPORT.md` },
    { label: links.changelog, href: `${REPO_BLOB}/CHANGELOG.md` },
    {
      label: links.bugReports,
      href: "https://github.com/elmusleh/independent-youtube-playlist-manager/issues",
    },
    { label: links.contributing, href: `${REPO_BLOB}/CONTRIBUTING.md` },
    { label: links.security, href: `${REPO_BLOB}/SECURITY.md` },
    { label: links.privacy, href: `${REPO_BLOB}/docs/PRIVACY_POLICY.md` },
    { label: links.terms, href: `${REPO_BLOB}/docs/TERMS_OF_SERVICE.md` },
    { label: links.impressum, href: `${REPO_BLOB}/docs/IMPRESSUM.md` },
    { label: links.license, href: `${REPO_BLOB}/LICENSE` },
  ];

  return (
    <footer className="no-print border-t border-line bg-surface/85 backdrop-blur-lg shadow-[0_-4px_20px_-8px_rgba(0,0,0,0.08)] dark:shadow-[0_-4px_20px_-8px_rgba(0,0,0,0.4)]">
      <div className="mx-auto flex max-w-[1400px] flex-col-reverse items-center gap-x-4 gap-y-2.5 px-4 sm:px-6 lg:px-8 py-3 text-center text-xs xl:flex-row xl:justify-between xl:text-start">
        <span dir="ltr" className="text-muted-ink text-[11px] sm:text-xs shrink-0">
          {messages.footer.copyright}
        </span>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 xl:flex-nowrap xl:justify-end">
          <nav
            aria-label={messages.footer.navLabel}
            className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 xl:flex-nowrap"
          >
            {footerLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] sm:text-xs text-muted-ink hover:text-accent-ink hover:underline transition-colors whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </div>
    </footer>
  );
}
