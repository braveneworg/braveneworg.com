import type { CtaBannerBlock } from '@/payload-types';

/**
 * The site's one call to action. Never "Get a free website audit": there are no
 * free audits, every audit is $250 (README decisions log).
 */
export const AUDIT_CTA = { label: 'Request a website audit', href: '/audit' } as const;

/** The closing band for routes whose layout is not a CMS page: the design's audit band. */
export const AUDIT_BANNER: CtaBannerBlock = {
  blockType: 'ctaBanner',
  heading: 'Send us your website.',
  body: "Within 2 business days of payment we'll send back a 5-minute recorded video: what's slow, what's broken on a phone, and what to fix first.",
  cta: AUDIT_CTA,
};

/** Production serves `www` and redirects the bare domain to it; a link may name either. */
const siteHost = (host: string): string => (host.startsWith('www.') ? host.slice('www.'.length) : host);

const withoutTrailingSlash = (path: string): string => (path.endsWith('/') ? path.slice(0, -1) : path);

/**
 * Whether a link leads to the audit page of this site: relative or absolute,
 * with or without a query, a hash or a trailing slash. Read against the
 * address of the page the link is on. Anything below the audit page (the pay
 * page) is a different page, and so is the same path on another site.
 */
export const isAuditHref = (href: string, pageUrl: string): boolean => {
  if (!URL.canParse(href, pageUrl)) {
    return false;
  }

  const link = new URL(href, pageUrl);

  return (
    siteHost(link.host) === siteHost(new URL(pageUrl).host) && withoutTrailingSlash(link.pathname) === AUDIT_CTA.href
  );
};

/** A stand-in for the page's address where none is at hand: a site path resolves against it, and no real site matches it. */
const ANY_PAGE = 'https://site.invalid/';

/**
 * Whether a path on this site leads to the audit page: `/audit`, with or
 * without a query, a hash or a trailing slash. For a component, which has
 * no page address to read a link against, so a full address or a relative
 * link is never one.
 */
export const isAuditPath = (href: string): boolean => href.startsWith('/') && isAuditHref(href, ANY_PAGE);
