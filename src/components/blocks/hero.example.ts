import type { HeroBlock } from '@/payload-types';

// Shared by the styleguide and the spec: the home hero of the design.
export const heroExample: HeroBlock = {
  blockType: 'hero',
  eyebrow: 'Wake Forest, NC · Serving the Triangle',
  heading: 'Websites that bring Triangle service businesses more calls.',
  subheading: 'Fast, mobile-first, accessible, and built by a senior engineer in Wake Forest.',
  primaryCta: { label: 'Request a website audit', href: '/audit' },
  secondaryCta: { label: 'See our work', href: '/work' },
  imagePlaceholder: 'Phone screenshot: client site, above the fold',
};
