import { useId } from 'react';

import Link from 'next/link';

import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { populated } from '@/lib/populated';
import { townPath } from '@/lib/routes';
import type { Town, TownsServedBlock } from '@/payload-types';

/**
 * The design's row of tint chips, one per town page. The heading stands over
 * them on a phone and beside them from md up.
 */
export const TownsServed = ({ heading, intro, towns }: TownsServedBlock) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="pt-8 md:pt-18">
      <Container className="flex flex-col gap-3.5 md:flex-row md:flex-wrap md:items-center md:gap-x-12 md:gap-y-6">
        <div className="flex flex-col gap-1.5">
          <Heading id={headingId} size="md">
            {heading}
          </Heading>
          {intro ? (
            <Text size="intro" tone="muted">
              {intro}
            </Text>
          ) : null}
        </div>
        <ul className="flex flex-wrap gap-2 md:gap-2.5">
          {populated<Town>(towns).map(({ id, name, slug }) => (
            <li key={id}>
              <Link
                href={townPath(slug)}
                className="bg-tint text-ink hover:text-accent focus-visible:outline-accent md:text-15 inline-flex items-center rounded-md px-3.5 py-2.5 text-sm font-medium focus-visible:outline-2 md:px-4 md:py-2.75"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
};
