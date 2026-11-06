import type { HeroBlock } from '@/payload-types';

// Shared by the styleguide and the spec.
export const heroExample: HeroBlock = {
  blockType: 'hero',
  heading: 'Websites that bring Triangle service businesses more calls.',
  subheading: 'Fast, mobile-first, accessible, built by a senior engineer in Wake Forest.',
  primaryCta: { label: 'Get a free website audit', href: '/audit' },
  secondaryCta: { label: 'See every package', href: '/services' },
};
