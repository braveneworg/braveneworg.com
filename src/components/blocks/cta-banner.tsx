import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import type { CtaBannerBlock } from '@/payload-types';

/** The design's accent band: the offer on the left, a white button on the right from md up. */
export const CtaBanner = ({ heading, body, cta }: CtaBannerBlock) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="pt-7 md:pt-18">
      <Container>
        <div className="bg-accent flex flex-col rounded-lg px-5 py-6 text-white md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-8 md:rounded-[10px] md:p-12">
          <div className="md:flex-1 md:basis-105">
            <Heading id={headingId} size="lg" className="text-white">
              {heading}
            </Heading>
            {body ? (
              <Text className="text-accent-soft text-15 md:text-17 mt-2 md:mt-2.5 md:max-w-[56ch]">{body}</Text>
            ) : null}
          </div>
          <Button href={cta.href} variant="white" size="lg" className="mt-4.5 md:mt-0">
            {cta.label}
          </Button>
        </div>
      </Container>
    </section>
  );
};
