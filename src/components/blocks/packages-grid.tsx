/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { BlockIcon } from '@/components/ui/block-icon';
import { Button } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { HeadingLink } from '@/components/ui/heading-link';
import { Text } from '@/components/ui/text';
import { populated } from '@/lib/populated';
import { servicePath } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { PackagesGridBlock, Service } from '@/payload-types';

import { Section } from './section';

interface TiersProps {
  title: string;
  tiers: NonNullable<Service['tiers']>;
}

const Tiers = ({ title, tiers }: TiersProps) => (
  <ul aria-label={`${title} tiers`} className="mt-1 flex flex-col gap-1 md:mt-2">
    {tiers.map(({ name, price, details }) => (
      <li key={name} className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-semibold">{name}</span>
        <span className="text-accent text-15 font-semibold md:text-lg">{price}</span>
        {details ? <span className="text-muted text-sm">{details}</span> : null}
      </li>
    ))}
  </ul>
);

interface PackageRowProps {
  service: Service;
  number: number;
}

// Lit in the accent while the row's title link is hovered or focused.
const FOLLOWS_TITLE = 'group-has-[a:hover]/row:bg-accent group-has-[a:focus-visible]/row:bg-accent transition-colors';

/**
 * One row of the design, behind the package's glyph, the darker orange in
 * a pale orange square, or its number in a disc when the owner has set no
 * glyph. On a phone the
 * price shares the title row and the timeline closes the summary; from md
 * up the price and timeline share a line under the title. A highlighted
 * package carries its tag after the title and an accent number. A plan with
 * tiers lists them instead of a price line.
 */
const PackageRow = ({
  service: { title, slug, summary, price, timeline, tiers, highlight, icon },
  number,
}: PackageRowProps) => {
  const hasTiers = tiers !== null && tiers !== undefined && tiers.length > 0;

  return (
    // `group/row` lets the glyph follow the title link's hover and focus: the
    // only link in a row is its title.
    <li className="group/row border-line flex gap-3.5 border-b py-4 md:gap-4 md:py-7">
      {icon ? (
        <span
          aria-hidden="true"
          className={cn(
            FOLLOWS_TITLE,
            'bg-orange-soft text-orange-deep flex size-9 shrink-0 items-center justify-center rounded-lg group-has-[a:focus-visible]/row:text-white group-has-[a:hover]/row:text-white md:size-11'
          )}
        >
          <BlockIcon name={icon} size={19} className="md:size-5.5" />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            FOLLOWS_TITLE,
            'font-display text-13 md:text-15 flex size-7 shrink-0 items-center justify-center rounded-full font-extrabold text-white md:size-8.5',
            highlight ? 'bg-accent' : 'bg-ink'
          )}
        >
          {number}
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* A long price (the audit's) wraps under the title instead of pushing past the column. */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 md:flex-col md:items-start md:gap-1">
          <Heading level={3} size="sm">
            <HeadingLink href={servicePath(slug)} className="transition-colors">
              {title}
            </HeadingLink>
            {highlight ? <span className="text-accent text-13 align-middle font-semibold"> · {highlight}</span> : null}
          </Heading>
          {hasTiers ? null : (
            <p className="text-accent text-15 font-semibold md:text-lg">
              {price}
              <span className="hidden md:inline"> · {timeline}</span>
            </p>
          )}
        </div>
        {hasTiers ? <Tiers title={title} tiers={tiers} /> : null}
        <Text size="small" tone="muted" className="mt-1 md:mt-2">
          {summary}
          {hasTiers ? null : <span className="md:hidden">. {timeline}.</span>}
        </Text>
      </div>
    </li>
  );
};

/** The packages on the chosen board's paper band, closed by the note behind its glyph. */
export const PackagesGrid = ({ heading, intro, services, note, noteIcon, cta }: PackagesGridBlock) => (
  <Section heading={heading} intro={intro} surface="paper">
    <div className="flex flex-col gap-5">
      <ol className="border-line grid border-t md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] md:gap-x-8">
        {populated<Service>(services).map((service, index) => (
          <PackageRow key={service.id} service={service} number={index + 1} />
        ))}
      </ol>
      {note ? (
        <Text size="caption" tone="muted" className="flex items-start gap-2.5">
          <BlockIcon name={noteIcon} size={18} className="text-orange-deep mt-0.5 shrink-0" />
          {note}
        </Text>
      ) : null}
      {cta?.href && cta.label ? (
        <div>
          <Button href={cta.href} variant="secondary">
            {cta.label}
          </Button>
        </div>
      ) : null}
    </div>
  </Section>
);
