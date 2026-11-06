import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import type { CtaBannerBlock } from '@/payload-types';

export const CtaBanner = ({ heading, body, cta }: CtaBannerBlock) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="bg-ink py-14 text-white sm:py-20">
      <Container className="flex flex-col items-start gap-6">
        <Heading id={headingId} size="xl" className="text-white">
          {heading}
        </Heading>
        {body ? <p className="max-w-2xl text-lg leading-relaxed text-white/90">{body}</p> : null}
        <Button href={cta.href} size="lg" className="focus-visible:outline-white">
          {cta.label}
        </Button>
      </Container>
    </section>
  );
};
