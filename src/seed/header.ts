/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Header } from '@/payload-types';

export const headerSeed: Omit<Header, 'id'> = {
  navItems: [
    { link: { label: 'Home', href: '/' } },
    { link: { label: 'Services', href: '/services' } },
    { link: { label: 'Work', href: '/work' } },
    { link: { label: 'About', href: '/about' } },
    { link: { label: 'Blog', href: '/blog' } },
    { link: { label: 'Contact', href: '/contact' } },
  ],
  cta: { label: 'Request a website audit', href: '/audit' },
};
