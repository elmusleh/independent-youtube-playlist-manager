/**
 * Internationalisation (i18n) foundation for the Independent YouTube Playlist Manager web portal.
 * Matches LabTurns's cookie-backed locale architecture and supports multiple popular languages
 * including RTL (Arabic).
 */
export const LOCALE_COOKIE = "iypm_locale";

export type LocaleDirection = "ltr" | "rtl";

export interface LocaleDefinition {
  readonly code: string;
  readonly short: string;
  readonly label: string;
  readonly nativeLabel: string;
  readonly dir: LocaleDirection;
}

export const SUPPORTED_LOCALES = [
  { code: "en", short: "EN", label: "English", nativeLabel: "English", dir: "ltr" },
  { code: "es", short: "ES", label: "Spanish", nativeLabel: "Español", dir: "ltr" },
  { code: "fr", short: "FR", label: "French", nativeLabel: "Français", dir: "ltr" },
  { code: "de", short: "DE", label: "German", nativeLabel: "Deutsch", dir: "ltr" },
  { code: "ar", short: "AR", label: "Arabic", nativeLabel: "العربية", dir: "rtl" },
  { code: "ja", short: "JA", label: "Japanese", nativeLabel: "日本語", dir: "ltr" },
] as const satisfies readonly LocaleDefinition[];

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number]["code"];

export const DEFAULT_LOCALE: LocaleCode = "en";

export function parseLocale(raw: string | null | undefined): LocaleCode {
  const norm = (raw ?? "").trim().toLowerCase();
  const match = SUPPORTED_LOCALES.find((l) => l.code === norm);
  return match ? match.code : DEFAULT_LOCALE;
}

export function getLocaleMeta(code: LocaleCode) {
  return SUPPORTED_LOCALES.find((l) => l.code === code) ?? SUPPORTED_LOCALES[0];
}
