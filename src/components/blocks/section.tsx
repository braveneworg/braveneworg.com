/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
 *
 * Straight after a hero whose phone hangs past the band's edge, the block
 * stands beside the hang from md up (`beside-hang` in `globals.css`): it
 * starts under the band, the heading and intro keep to the left of the
 * phone's column, and they hold the content 32px or more below the phone's
 * foot. The paper band closes up to 24px of white and 40px of padding there,
 * so its heading clears the fold of a laptop.
 */
export const Section = ({ heading, intro, surface = 'white', children }: SectionProps) => {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        'beside-hang',
        surface === 'paper'
          ? 'bg-paper border-line md:after-hang:mt-6 md:after-hang:pt-10 mt-9 border-y pt-8 pb-7 md:mt-16 md:pt-16 md:pb-14'
          : 'pt-9 md:pt-18'
      )}
    >
      <Container className="flex flex-col gap-4.5 md:gap-7">
        {/* Both sizes are unset unless the block follows a hang, and then the width is the design's 768px at most. */}
        <div className="flex max-w-3xl flex-col gap-1.5 md:min-h-[calc(var(--hang-depth)_-_3.75rem)] md:max-w-[min(48rem,calc(100%_-_var(--hang-column,0px)))] md:gap-2">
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
