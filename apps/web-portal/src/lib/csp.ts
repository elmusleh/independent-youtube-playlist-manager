/**
 * Static Content-Security-Policy for the public IYPM web portal.
 *
 * Kept header-based (without per-request nonces) so `/` remains 100% statically
 * prerendered and CDN-cached on Vercel. `'unsafe-inline'` in `script-src` is
 * required for Next.js static RSC flight payloads (`self.__next_f.push(...)`)
 * and our static pre-paint theme/locale script, while still blocking untrusted
 * external script origins, framing, object embeds, base-tag hijacking, and
 * unauthorized network destinations.
 */
export function buildPortalCsp(): string {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
    "connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com",
  ].join("; ");
}
