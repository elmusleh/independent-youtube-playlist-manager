import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, getLocaleMeta, parseLocale, SUPPORTED_LOCALES } from "./i18n";
import { DEFAULT_THEME, parseTheme, themeChoiceToAttribute } from "./theme";
import { SPEED_INSIGHTS_SAMPLE_RATE } from "./site";
import { formatReleaseNotesLabel, getPortalMessages, PORTAL_MESSAGES } from "./translations";

describe("web-portal theme helpers", () => {
  it("parses valid theme choices and falls back to system", () => {
    expect(parseTheme("light")).toBe("light");
    expect(parseTheme("DARK")).toBe("dark");
    expect(parseTheme(" light ")).toBe("light");
    expect(parseTheme("system")).toBe(DEFAULT_THEME);
    expect(parseTheme("")).toBe(DEFAULT_THEME);
    expect(parseTheme(null)).toBe(DEFAULT_THEME);
    expect(parseTheme(undefined)).toBe(DEFAULT_THEME);
    expect(parseTheme("sepia")).toBe(DEFAULT_THEME);
  });

  it("maps theme choice to data-theme attribute (undefined for system)", () => {
    expect(themeChoiceToAttribute("light")).toBe("light");
    expect(themeChoiceToAttribute("dark")).toBe("dark");
    expect(themeChoiceToAttribute("system")).toBeUndefined();
  });

  it("samples Speed Insights conservatively to stay within Hobby team limits", () => {
    expect(SPEED_INSIGHTS_SAMPLE_RATE).toBeGreaterThan(0);
    expect(SPEED_INSIGHTS_SAMPLE_RATE).toBeLessThanOrEqual(0.25);
  });
});

describe("web-portal i18n helpers & translations", () => {
  it("parses supported locales and falls back to en", () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(parseLocale(locale.code)).toBe(locale.code);
      expect(parseLocale(locale.code.toUpperCase())).toBe(locale.code);
    }
    expect(parseLocale("unknown")).toBe(DEFAULT_LOCALE);
    expect(parseLocale(undefined)).toBe(DEFAULT_LOCALE);
    expect(parseLocale(null)).toBe(DEFAULT_LOCALE);
  });

  it("marks Arabic as RTL and other locales as LTR", () => {
    expect(getLocaleMeta("ar").dir).toBe("rtl");
    expect(getLocaleMeta("en").dir).toBe("ltr");
    expect(getLocaleMeta("de").dir).toBe("ltr");
    expect(getLocaleMeta("es").dir).toBe("ltr");
    expect(getLocaleMeta("fr").dir).toBe("ltr");
    expect(getLocaleMeta("ja").dir).toBe("ltr");
  });

  it("provides complete non-empty message bundles for every supported locale", () => {
    for (const { code } of SUPPORTED_LOCALES) {
      const msg = getPortalMessages(code);
      expect(msg).toBe(PORTAL_MESSAGES[code]);
      expect(msg.meta.title.trim().length).toBeGreaterThan(0);
      expect(msg.hero.headline.trim().length).toBeGreaterThan(0);
      expect(msg.hero.subheadline.trim().length).toBeGreaterThan(0);
      expect(msg.install.releaseNotesTemplate).toContain("{tag}");
      expect(formatReleaseNotesLabel(msg.install.releaseNotesTemplate, "v1.3.0")).toContain(
        "v1.3.0"
      );
      for (const value of Object.values(msg.footer.links)) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
      for (const value of Object.values(msg.controls)) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
