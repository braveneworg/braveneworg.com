/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { AUDIT_CTA } from '@/lib/audit-cta';
import { browserSentry } from '@/lib/browser-sentry';

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

// The error itself is never shown: in production Next.js replaces server error
// messages anyway, and a client error message is no use to a visitor.
export default function ErrorPage({ error, retry }: ErrorPageProps) {
  // An error boundary swallows what it catches, so Sentry's own handlers never see it.
  useEffect(() => {
    void browserSentry.report(error);
  }, [error]);

  return (
    <Container className="flex flex-col items-start gap-6 pt-9 md:pt-18">
      <Heading level={1} size="xl">
        Something went wrong
      </Heading>
      <Text size="lead" tone="muted">
        This page did not load. Try again, or get in touch another way.
      </Text>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={retry} variant="secondary">
          Try again
        </Button>
        <Button href={AUDIT_CTA.href}>{AUDIT_CTA.label}</Button>
      </div>
    </Container>
  );
}
