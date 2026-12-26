"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  DEFAULT_LOCALE,
  getLocaleMeta,
  LOCALE_COOKIE,
  parseLocale,
  type LocaleCode,
} from "@/lib/i18n";
import { DEFAULT_THEME, parseTheme, THEME_COOKIE, type ThemeChoice } from "@/lib/theme";
import { getPortalMessages, type PortalMessages } from "@/lib/translations";

interface PreferencesContextValue {
  locale: LocaleCode;
  setLocale: (next: LocaleCode) => void;
  messages: PortalMessages;
  theme: ThemeChoice;
  setTheme: (next: ThemeChoice) => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

const PREFS_CHANGED_EVENT = "iypm:preferences-changed";

function readCookie(name: string): string | null {
  if (typeof document === "undefined" || !document.cookie) return null;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx > 0 && part.slice(0, idx).trim() === name) {
      return part.slice(idx + 1).trim();
    }
  }
  return null;
}

function subscribePreferences(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(PREFS_CHANGED_EVENT, onChange);
  return () => {
    window.removeEventListener(PREFS_CHANGED_EVENT, onChange);
  };
}

function getClientLocale(): LocaleCode {
  return parseLocale(readCookie(LOCALE_COOKIE));
}

function getClientTheme(): ThemeChoice {
  return parseTheme(readCookie(THEME_COOKIE));
}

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
  const locale = useSyncExternalStore(subscribePreferences, getClientLocale, () => initialLocale);
  const theme = useSyncExternalStore(subscribePreferences, getClientTheme, () => initialTheme);
  const themeRafRef = useRef<number | null>(null);

  const messages = useMemo(() => getPortalMessages(locale), [locale]);

  useEffect(() => {
    const meta = getLocaleMeta(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = meta.dir;
    document.title = getPortalMessages(locale).meta.title;
  }, [locale]);

  useEffect(() => {
    return () => {
      if (themeRafRef.current !== null) {
        window.cancelAnimationFrame(themeRafRef.current);
      }
      document.documentElement.classList.remove("theme-switching");
    };
  }, []);

  const setLocale = useCallback((next: LocaleCode) => {
    const meta = getLocaleMeta(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = next;
    document.documentElement.dir = meta.dir;
    document.title = getPortalMessages(next).meta.title;
    window.dispatchEvent(new Event(PREFS_CHANGED_EVENT));
  }, []);

  const setTheme = useCallback((next: ThemeChoice) => {
    const root = document.documentElement;
    if (themeRafRef.current !== null) {
      window.cancelAnimationFrame(themeRafRef.current);
    }
    root.classList.add("theme-switching");
    if (next === "system") {
      root.removeAttribute("data-theme");
      document.cookie = `${THEME_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    } else {
      root.setAttribute("data-theme", next);
      document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    }
    void root.offsetHeight;
    themeRafRef.current = window.requestAnimationFrame(() => {
      root.classList.remove("theme-switching");
      themeRafRef.current = null;
    });
    window.dispatchEvent(new Event(PREFS_CHANGED_EVENT));
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({ locale, setLocale, messages, theme, setTheme }),
    [locale, setLocale, messages, theme, setTheme]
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
