/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Metadata } from 'next';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { AUDIT_CTA } from '@/lib/audit-cta';

// Next adds `noindex` to a 404 on its own, and the layout's robots tag went
// out beside it: once the site is open to search engines, the two disagree.
// The page states its own, so every robots tag on a 404 says no.
export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <Container className="flex flex-col items-start gap-6 pt-9 md:pt-18">
      <p className="text-orange-deep text-13 font-semibold tracking-[0.08em] uppercase md:text-sm">404</p>
      <Heading level={1} size="xl">
        Page not found
      </Heading>
      <Text size="lead" tone="muted">
        That page does not exist or has moved.
      </Text>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button href="/" variant="secondary">
          Home
        </Button>
        <Button href="/services" variant="secondary">
          Services
        </Button>
        <Button href={AUDIT_CTA.href}>{AUDIT_CTA.label}</Button>
      </div>
    </Container>
  );
}
