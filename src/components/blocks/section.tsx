import { type ReactNode, useId } from 'react';

import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface SectionProps {
  heading: string;
  intro?: string | null;
  tone?: 'white' | 'tint';
  children: ReactNode;
}

/** A block's band: an h2 that names the region, an optional intro, content. */
export const Section = ({ heading, intro, tone = 'white', children }: SectionProps) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={cn('py-14 sm:py-20', tone === 'tint' ? 'bg-tint' : 'bg-white')}>
      <Container className="flex flex-col gap-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <Heading id={headingId}>{heading}</Heading>
          {intro ? <Text tone="muted">{intro}</Text> : null}
        </div>
        {children}
      </Container>
    </section>
  );
};
