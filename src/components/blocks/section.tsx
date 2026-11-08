import { type ReactNode, useId } from 'react';

import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface SectionProps {
  heading: string;
  intro?: string | null;
  /** `paper`: the chosen boards' full-bleed off-white band between hairlines. */
  surface?: 'white' | 'paper';
  children: ReactNode;
}

/**
 * A block's band: an h2 that names the region, an optional intro, then the
 * content. On the white page bands are spaced by their top padding alone,
 * 36px on a phone and 72px from md up as in the design; the paper band is
 * spaced by its top margin instead and padded inside its hairlines. The
 * footer's margin closes the page.
 */
export const Section = ({ heading, intro, surface = 'white', children }: SectionProps) => {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        surface === 'paper'
          ? 'bg-paper border-line mt-9 border-y pt-8 pb-7 md:mt-16 md:pt-16 md:pb-14'
          : 'pt-9 md:pt-18'
      )}
    >
      <Container className="flex flex-col gap-4.5 md:gap-7">
        <div className="flex max-w-3xl flex-col gap-1.5 md:gap-2">
          <Heading id={headingId} size="xl">
            {heading}
          </Heading>
          {intro ? (
            <Text size="intro" tone="muted">
              {intro}
            </Text>
          ) : null}
        </div>
        {children}
      </Container>
    </section>
  );
};
