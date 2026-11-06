import type { CtaBannerBlock } from '@/payload-types';

// Shared by the styleguide and the spec.
export const ctaBannerExample: CtaBannerBlock = {
  blockType: 'ctaBanner',
  heading: 'Your website on a phone.',
  body: 'A 5-minute recorded video: mobile experience, speed, accessibility, local SEO, one clear fix list.',
  cta: { label: 'Get a free website audit', href: '/audit' },
};
