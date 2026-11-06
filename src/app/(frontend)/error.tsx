'use client';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { AUDIT_CTA } from '@/lib/audit-cta';

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

// The error itself is never shown: in production Next.js replaces server error
// messages anyway, and a client error message is no use to a visitor.
export default function ErrorPage({ retry }: ErrorPageProps) {
  return (
    <Container className="flex max-w-3xl flex-col items-start gap-6 py-20 sm:py-28">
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
