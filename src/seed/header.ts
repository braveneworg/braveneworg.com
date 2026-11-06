import type { Header } from '@/payload-types';

export const headerSeed: Omit<Header, 'id'> = {
  navItems: [
    { link: { label: 'Services', href: '/services' } },
    { link: { label: 'Work', href: '/work' } },
    { link: { label: 'About', href: '/about' } },
    { link: { label: 'Blog', href: '/blog' } },
  ],
  cta: { label: 'Get a free website audit', href: '/audit' },
};
