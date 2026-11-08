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
