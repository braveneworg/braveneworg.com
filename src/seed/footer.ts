import type { Footer } from '@/payload-types';

export const footerSeed: Omit<Footer, 'id'> = {
  links: [
    { link: { label: 'Services', href: '/services' } },
    { link: { label: 'Work', href: '/work' } },
    { link: { label: 'About', href: '/about' } },
    { link: { label: 'Blog', href: '/blog' } },
    { link: { label: 'Get a free website audit', href: '/audit' } },
    { link: { label: 'Privacy', href: '/privacy' } },
    { link: { label: 'Terms', href: '/terms' } },
  ],
  // The business plan: the two sites link to each other only in the footer.
  externalLinks: [{ link: { label: 'mkelley33.com', href: 'https://mkelley33.com' } }],
  // TODO: LLC and insurance line pending from the owner.
  legal: 'Brave New Org',
};
