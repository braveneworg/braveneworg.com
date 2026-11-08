import { type ReactNode, useId } from 'react';

import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';

interface SectionProps {
  heading: string;
  intro?: string | null;
  children: ReactNode;
}

/**
 * A block's band on the white page: an h2 that names the region, an optional
 * intro, then the content. Bands are spaced by their top padding alone, 36px
 * on a phone and 72px from md up as in the design; the footer's margin closes
 * the page.
 */
export const Section = ({ heading, intro, children }: SectionProps) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="pt-9 md:pt-18">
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
