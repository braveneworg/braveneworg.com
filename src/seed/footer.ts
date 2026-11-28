/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
