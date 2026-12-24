"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_LOCALE, getLocaleMeta, LOCALE_COOKIE, type LocaleCode } from "@/lib/i18n";
import { DEFAULT_THEME, THEME_COOKIE, type ThemeChoice } from "@/lib/theme";
import { getPortalMessages, type PortalMessages } from "@/lib/translations";

interface PreferencesContextValue {
  locale: LocaleCode;
  setLocale: (next: LocaleCode) => void;
  messages: PortalMessages;
  theme: ThemeChoice;
  setTheme: (next: ThemeChoice) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

interface PreferencesProviderProps {
  initialLocale?: LocaleCode;
  initialTheme?: ThemeChoice;
  children: React.ReactNode;
}

export function PreferencesProvider({
  initialLocale = DEFAULT_LOCALE,
  initialTheme = DEFAULT_THEME,
  children,
}: PreferencesProviderProps) {
  const [locale, setLocale] = useState<LocaleCode>(initialLocale);
  const [theme, setTheme] = useState<ThemeChoice>(initialTheme);
  const localeMounted = useRef(false);
  const themeMounted = useRef(false);

  const messages = useMemo(() => getPortalMessages(locale), [locale]);

  useEffect(() => {
    if (!localeMounted.current) {
      localeMounted.current = true;
      return;
    }
    const meta = getLocaleMeta(locale);
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = locale;
    document.documentElement.dir = meta.dir;
    document.title = getPortalMessages(locale).meta.title;
  }, [locale]);

  useEffect(() => {
    if (!themeMounted.current) {
      themeMounted.current = true;
      return;
    }
    const root = document.documentElement;
    root.classList.add("theme-switching");
    if (theme === "system") {
      root.removeAttribute("data-theme");
      document.cookie = `${THEME_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    } else {
      root.setAttribute("data-theme", theme);
      document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; SameSite=Lax`;
    }
    void root.offsetHeight;
    const raf = window.requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
    });
    return () => {
      window.cancelAnimationFrame(raf);
      root.classList.remove("theme-switching");
    };
  }, [theme]);

  const value = useMemo<PreferencesContextValue>(
    () => ({ locale, setLocale, messages, theme, setTheme }),
    [locale, messages, theme]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    return {
      locale: DEFAULT_LOCALE,
      setLocale: () => {},
      messages: getPortalMessages(DEFAULT_LOCALE),
      theme: DEFAULT_THEME,
      setTheme: () => {},
    };
  }
  return ctx;
}
