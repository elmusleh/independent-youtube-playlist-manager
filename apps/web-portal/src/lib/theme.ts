/**
 * Theme preference persistence (System / Light / Dark) for the web portal.
 * Mirrors LabTurns's zero-flash cookie + `data-theme` architecture.
 */
export const THEME_COOKIE = "iypm_theme";

export type ThemeChoice = "system" | "light" | "dark";

export const DEFAULT_THEME: ThemeChoice = "system";

export function parseTheme(raw: string | null | undefined): ThemeChoice {
  const norm = (raw ?? "").trim().toLowerCase();
  if (norm === "light" || norm === "dark") return norm;
  return DEFAULT_THEME;
}

export function themeChoiceToAttribute(theme: ThemeChoice): "light" | "dark" | undefined {
  return theme === "light" || theme === "dark" ? theme : undefined;
}
