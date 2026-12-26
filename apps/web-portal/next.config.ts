import type { NextConfig } from "next";
import { buildPortalCsp } from "./src/lib/csp";

const nextConfig: NextConfig = {
  outputFileTracingRoot: __dirname,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: buildPortalCsp() },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // Vercel serves files from `public/` with `cache-control: max-age=0,
        // must-revalidate`, so every visit pays a blocking round-trip before the logo
        // can paint. Keep them fresh for an hour, then revalidate in the background:
        // image updates still propagate, but repeat visits never wait.
        source: "/:file(logo.webp|og-image.png|icon.png|chrome.svg|edge.svg|firefox.svg)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
