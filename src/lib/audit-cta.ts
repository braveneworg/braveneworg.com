import type { CtaBannerBlock } from '@/payload-types';

/**
 * The site's one call to action. Not the plan's "Get a free website audit": the
 * owner prices a requested audit at $250 (README decisions log).
 */
export const AUDIT_CTA = { label: 'Request a website audit', href: '/audit' } as const;

/** The closing band for routes whose layout is not a CMS page: the design's audit band. */
export const AUDIT_BANNER: CtaBannerBlock = {
  blockType: 'ctaBanner',
  heading: 'Send us your website.',
  body: "We'll send back a 5-minute recorded video within 2 business days: what's slow, what's broken on a phone, and what to fix first.",
  cta: AUDIT_CTA,
};
