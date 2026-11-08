import type { CtaBannerBlock } from '@/payload-types';

// Shared by the styleguide and the spec: the audit band of the design.
export const ctaBannerExample: CtaBannerBlock = {
  blockType: 'ctaBanner',
  heading: 'Send us your website.',
  body: "Within 2 business days of payment we'll send back a 5-minute recorded video: what's slow, what's broken on a phone, and what to fix first.",
  icon: 'video',
  cta: { label: 'Request a website audit', href: '/audit' },
};
