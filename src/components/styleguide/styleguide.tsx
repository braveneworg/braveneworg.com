/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type ReactNode, useId } from 'react';

import { Container } from '@/components/ui/container';
import { Heading, type headingVariants } from '@/components/ui/heading';
import { Text, type textVariants } from '@/components/ui/text';
import { cn } from '@/lib/utils';

import { BlockGallery } from './block-gallery';
import { PrimitiveGallery } from './primitive-gallery';

// Literal class names, so Tailwind sees every one of them.
const COLOURS = [
  { name: 'ink', value: '#0B2545', swatch: 'bg-ink' },
  { name: 'accent', value: '#1D5FD6', swatch: 'bg-accent' },
  { name: 'accent-deep', value: '#174CAB', swatch: 'bg-accent-deep' },
  { name: 'tint', value: '#EEF3FB', swatch: 'bg-tint' },
  { name: 'muted', value: '#3B4B66', swatch: 'bg-muted' },
  { name: 'line', value: '#D5DEEC', swatch: 'bg-line' },
  { name: 'line-dashed', value: '#B7C6DF', swatch: 'bg-line-dashed' },
  { name: 'ink-soft', value: '#C9D6EA', swatch: 'bg-ink-soft' },
  { name: 'ink-line', value: '#4A6A99', swatch: 'bg-ink-line' },
  { name: 'accent-soft', value: '#E3ECFB', swatch: 'bg-accent-soft' },
  { name: 'orange', value: '#F97316', swatch: 'bg-orange' },
  { name: 'orange-light', value: '#FCA04C', swatch: 'bg-orange-light' },
  { name: 'orange-deep', value: '#C2410C', swatch: 'bg-orange-deep' },
  { name: 'orange-soft', value: '#FFEDD5', swatch: 'bg-orange-soft' },
  { name: 'white', value: '#FFFFFF', swatch: 'bg-white' },
];

type HeadingSize = NonNullable<NonNullable<Parameters<typeof headingVariants>[0]>['size']>;
const HEADING_SIZES: HeadingSize[] = ['display', 'xl', 'lg', 'md', 'feature', 'sm'];

type TextSize = NonNullable<NonNullable<Parameters<typeof textVariants>[0]>['size']>;
const TEXT_SIZES: TextSize[] = ['lead', 'intro', 'body', 'small', 'caption'];

const SPACING = [
  { step: '2', bar: 'w-2' },
  { step: '4', bar: 'w-4' },
  { step: '6', bar: 'w-6' },
  { step: '8', bar: 'w-8' },
  { step: '12', bar: 'w-12' },
  { step: '16', bar: 'w-16' },
  { step: '20', bar: 'w-20' },
];

const Band = ({ heading, children }: { heading: string; children: ReactNode }) => {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-6 py-12">
      <Container>
        <Heading id={headingId}>{heading}</Heading>
      </Container>
      {children}
    </section>
  );
};

export const Styleguide = () => (
  <div className="pb-20">
    <Container className="py-12">
      <Heading level={1} size="xl">
        Styleguide
      </Heading>
      <Text tone="muted">Blueprint tokens, primitives and every CMS block. Not served in production.</Text>
    </Container>
    <Band heading="Colours">
      <Container>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {COLOURS.map(({ name, value, swatch }) => (
            <div key={name} className="flex flex-col-reverse gap-2">
              <dt className="text-sm">
                <span className="font-semibold">{name}</span> <span className="text-muted font-mono">{value}</span>
              </dt>
              <dd className={cn('border-line h-16 rounded-md border', swatch)} />
            </div>
          ))}
        </dl>
      </Container>
    </Band>
    <Band heading="Type scale">
      <Container className="flex flex-col gap-4">
        {HEADING_SIZES.map((size) => (
          <Heading key={size} level={3} size={size}>
            Heading {size}: Manrope
          </Heading>
        ))}
        {TEXT_SIZES.map((size) => (
          <Text key={size} size={size}>
            Text {size}: IBM Plex Sans
          </Text>
        ))}
      </Container>
    </Band>
    <Band heading="Spacing">
      <Container className="flex flex-col gap-2">
        {SPACING.map(({ step, bar }) => (
          <div key={step} className="flex items-center gap-4">
            <span className="text-muted w-8 font-mono text-sm">{step}</span>
            <span className={cn('bg-accent h-4', bar)} />
          </div>
        ))}
      </Container>
    </Band>
    <Band heading="Primitives">
      <Container>
        <PrimitiveGallery />
      </Container>
    </Band>
    <Band heading="Blocks">
      <BlockGallery />
    </Band>
  </div>
);
