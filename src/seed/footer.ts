/* Copyright (c) 2026 Brave New Org, LLC. All rights reserved.
 * This file is the site's content, not code, and is not covered by the
 * Mozilla Public License 2.0. See NOTICE.md. */

import type { Footer } from '@/payload-types';

export const footerSeed: Omit<Footer, 'id'> = {
  // The design's "Company" column; Services, Work and the audit are in the header.
  links: [
    { link: { label: 'About', href: '/about' } },
    { link: { label: 'Blog', href: '/blog' } },
    { link: { label: 'Contact', href: '/contact' } },
    { link: { label: 'Privacy', href: '/privacy' } },
    { link: { label: 'Terms', href: '/terms' } },
  ],
  // The business plan: the two sites link to each other only in the footer.
  externalLinks: [{ link: { label: 'mkelley33.com', href: 'https://mkelley33.com' } }],
  // The legal name (the owner, 2026-11-11). TODO: the insurance line is pending from the owner.
  legal: 'Brave New Org, LLC',
};
