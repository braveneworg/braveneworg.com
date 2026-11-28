/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useId } from 'react';

import { BlockIcon } from '@/components/ui/block-icon';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import type { CtaBannerBlock } from '@/payload-types';

/**
 * The design's accent band, deepening toward its bottom right: the offer on
 * the left behind its glyph, a white button on the right from md up. A
 * button to the audit is the orange one there too, and keeps the white
 * focus outline, the only one that shows on the band.
 */
export const CtaBanner = ({ heading, body, icon, cta }: CtaBannerBlock) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="pt-7 md:pt-16">
      <Container>
        <div className="from-accent to-accent-deep flex flex-col rounded-lg bg-linear-to-br px-5 py-6 text-white md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-8 md:rounded-[10px] md:p-12">
          <div className="flex flex-col gap-3.5 md:flex-1 md:basis-105 md:flex-row md:gap-5">
            {icon ? (
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-white/15 md:size-13"
              >
                <BlockIcon name={icon} size={22} className="md:size-6.5" />
              </span>
            ) : null}
            <div>
              <Heading id={headingId} size="lg" className="text-white">
                {heading}
              </Heading>
              {body ? (
                <Text className="text-accent-soft text-15 md:text-17 mt-2 md:mt-2.5 md:max-w-[56ch]">{body}</Text>
              ) : null}
            </div>
          </div>
          <Button href={cta.href} variant="white" size="lg" className="mt-4.5 focus-visible:outline-white md:mt-0">
            {cta.label}
          </Button>
        </div>
      </Container>
    </section>
  );
};
