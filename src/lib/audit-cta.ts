import type { CtaBannerBlock } from '@/payload-types';

/**
 * The site's one call to action. Not the plan's "Get a free website audit": the
 * owner prices a requested audit at $250 (README decisions log).
 */
export const AUDIT_CTA = { label: 'Request a website audit', href: '/audit' } as const;

/** The closing banner for routes whose layout is not a CMS page. */
export const AUDIT_BANNER: CtaBannerBlock = {
  blockType: 'ctaBanner',
  heading: 'Your website on a phone.',
  body: 'A 5-minute recorded video: mobile experience, speed, accessibility, local SEO, one clear fix list.',
  cta: AUDIT_CTA,
};
