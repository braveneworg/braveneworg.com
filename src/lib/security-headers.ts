/** The request header the proxy carries the CSP nonce in. */
export const NONCE_HEADER = 'x-nonce';

const TURNSTILE = 'https://challenges.cloudflare.com';
const VERCEL_VITALS = 'https://vitals.vercel-insights.com';

/**
 * Sent on every response, the admin and API included. HSTS covers this host
 * only: `includeSubDomains` and `preload` bind every subdomain to HTTPS for
 * years, so add them only once each one is confirmed to serve HTTPS.
 */
export const BASE_SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=63072000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
} as const;

/**
 * The admin and API keep Payload's own scripts, so they get no script policy,
 * only protection from being framed by another site (clickjacking).
 */
export const ADMIN_CSP = "frame-ancestors 'self'";

interface CspOptions {
  nonce: string;
  /** React uses `eval` in development to rebuild server error stacks; never in production. */
  isDev: boolean;
  /** The media bucket's origin, when S3 is configured. */
  s3Host?: string;
}

/**
 * The site's Content-Security-Policy. Scripts run only with this request's
 * nonce, or when a nonced script loads them (`'strict-dynamic'`): Next.js's
 * own scripts, Turnstile and Vercel Analytics.
 */
export const buildCsp = ({ nonce, isDev, s3Host }: CspOptions): string =>
  [
    "default-src 'self'",
    ["script-src 'self'", `'nonce-${nonce}'`, "'strict-dynamic'", TURNSTILE, ...(isDev ? ["'unsafe-eval'"] : [])].join(
      ' '
    ),
    `frame-src ${TURNSTILE}`,
    ["img-src 'self' data:", ...(s3Host ? [s3Host] : [])].join(' '),
    `connect-src 'self' ${TURNSTILE} ${VERCEL_VITALS}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    // 'self', not 'none': the admin's Live Preview pane frames site pages
    // from the same origin. No other site may frame them.
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

/** `https://<bucket>.s3.<region>.amazonaws.com`, once both are configured. */
export const s3Origin = (bucket: string | undefined, region: string | undefined): string | undefined =>
  bucket && region ? `https://${bucket}.s3.${region}.amazonaws.com` : undefined;

const PAYLOAD_PATHS = /^\/(admin|api)(\/|$)/;

/**
 * Payload's admin and its REST and GraphQL API load their own scripts without
 * the site's nonce, so the strict policy covers everything but them.
 */
export const usesStrictPolicy = (pathname: string): boolean => !PAYLOAD_PATHS.test(pathname);
