/* Copyright (c) 2026 Brave New Org, LLC. All rights reserved.
 * This file is the site's content, not code, and is not covered by the
 * Mozilla Public License 2.0. See NOTICE.md. */

import { AUDIT_CTA } from '@/lib/audit-cta';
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
  cta: AUDIT_CTA,
};
