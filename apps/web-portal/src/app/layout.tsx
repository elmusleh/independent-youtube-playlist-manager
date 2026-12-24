import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Inter } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { PreferencesProvider } from "@/components/PreferencesProvider";
import { getLocaleMeta, LOCALE_COOKIE, parseLocale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import { parseTheme, THEME_COOKIE, themeChoiceToAttribute } from "@/lib/theme";
import { getPortalMessages } from "@/lib/translations";

const inter = Inter({ subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const jar = await cookies();
  const locale = parseLocale(jar.get(LOCALE_COOKIE)?.value);
  const messages = getPortalMessages(locale);

  return {
    metadataBase: new URL(SITE_URL),
    title: messages.meta.title,
    description: messages.meta.description,
    keywords: [
      "YouTube playlist editor",
      "YouTube playlist helper",
      "independent youtube playlist manager",
      "offline YouTube playlists",
      "browser extension",
      "Chrome Web Store",
      "Microsoft Edge Add-on",
      "Firefox Add-on",
      "zero quota scraping",
      "playlist backup",
    ],
    authors: [{ name: "Independent YouTube Playlist Manager Team" }],
    openGraph: {
      title: "Independent YouTube Playlist Manager | Official Web Portal & Dashboard",
      description:
        "The offline-first, multi-device YouTube playlist powerhouse with zero API quota limits.",
      type: "website",
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: "Independent YouTube Playlist Manager logo",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Independent YouTube Playlist Manager | Official Web Portal & Dashboard",
      description:
        "The offline-first, multi-device YouTube playlist powerhouse with zero API quota limits.",
      images: ["/og-image.png"],
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfcfd" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0d12" },
  ],
};

const SOFTWARE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Independent YouTube Playlist Manager",
  description:
    "Curate, bulk-reorder, and sync 500+ video playlists with zero quota limits. Local-first speed with multi-tier scraping, IndexedDB persistence, and cross-device cloud sync.",
  operatingSystem: ["Windows", "macOS", "Linux", "Android"],
  applicationCategory: "BrowserExtension",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jar = await cookies();
  const initialTheme = parseTheme(jar.get(THEME_COOKIE)?.value);
  const initialLocale = parseLocale(jar.get(LOCALE_COOKIE)?.value);
  const localeMeta = getLocaleMeta(initialLocale);
  const dataTheme = themeChoiceToAttribute(initialTheme);

  return (
    <html
      lang={initialLocale}
      dir={localeMeta.dir}
      data-theme={dataTheme}
      className="scroll-smooth"
    >
      <body
        className={`${inter.className} bg-bg text-fg min-h-dvh antialiased selection:bg-red-500/15 selection:text-red-900 dark:selection:text-red-200`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_JSON_LD) }}
        />
        <PreferencesProvider initialLocale={initialLocale} initialTheme={initialTheme}>
          {children}
        </PreferencesProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
