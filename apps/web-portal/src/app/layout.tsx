import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { PreferencesProvider } from "@/components/PreferencesProvider";
import { DEFAULT_LOCALE, getLocaleMeta, LOCALE_COOKIE, SUPPORTED_LOCALES } from "@/lib/i18n";
import { SITE_URL, SPEED_INSIGHTS_SAMPLE_RATE } from "@/lib/site";
import { THEME_COOKIE } from "@/lib/theme";
import { getPortalMessages } from "@/lib/translations";

const inter = Inter({ subsets: ["latin"] });

const DEFAULT_MESSAGES = getPortalMessages(DEFAULT_LOCALE);
const DEFAULT_LOCALE_META = getLocaleMeta(DEFAULT_LOCALE);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_MESSAGES.meta.title,
  description: DEFAULT_MESSAGES.meta.description,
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
    title: DEFAULT_MESSAGES.meta.title,
    description: DEFAULT_MESSAGES.meta.description,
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
    title: DEFAULT_MESSAGES.meta.title,
    description: DEFAULT_MESSAGES.meta.description,
    images: ["/og-image.png"],
  },
};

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

const SUPPORTED_LOCALE_CODES = SUPPORTED_LOCALES.map((l) => l.code);

/**
 * Applies saved theme and locale cookies before first paint without calling `cookies()` on the
 * server, keeping `/` statically prerendered and 100% CDN-cached on Vercel with zero theme/RTL flash.
 */
const PREFERENCES_INIT_SCRIPT = `(function(){try{var c=document.cookie?document.cookie.split(";"):[];var m={};for(var i=0;i<c.length;i++){var p=c[i].indexOf("=");if(p>0){m[c[i].slice(0,p).trim()]=c[i].slice(p+1).trim();}}var r=document.documentElement;var t=(m["${THEME_COOKIE}"]||"").toLowerCase();if(t==="light"||t==="dark"){r.setAttribute("data-theme",t);}var l=(m["${LOCALE_COOKIE}"]||"").toLowerCase();if(${JSON.stringify(SUPPORTED_LOCALE_CODES)}.indexOf(l)!==-1){r.lang=l;r.dir=l==="ar"?"rtl":"ltr";}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang={DEFAULT_LOCALE}
      dir={DEFAULT_LOCALE_META.dir}
      className="scroll-smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_INIT_SCRIPT }} />
      </head>
      <body
        className={`${inter.className} bg-bg text-fg min-h-dvh antialiased selection:bg-red-500/15 selection:text-red-900 dark:selection:text-red-200`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SOFTWARE_JSON_LD) }}
        />
        <PreferencesProvider>{children}</PreferencesProvider>
        <Analytics />
        <SpeedInsights sampleRate={SPEED_INSIGHTS_SAMPLE_RATE} />
      </body>
    </html>
  );
}
