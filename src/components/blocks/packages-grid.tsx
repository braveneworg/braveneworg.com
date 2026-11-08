import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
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

/**
 * One numbered row of the design. On a phone the price shares the title row
 * and the timeline closes the summary; from md up the price and timeline
 * share a line under the title. A highlighted package carries its tag after
 * the title and an accent number. A plan with tiers lists them instead of a
 * price line.
 */
const PackageRow = ({
  service: { title, slug, summary, price, timeline, tiers, highlight },
  number,
}: PackageRowProps) => {
  const hasTiers = tiers !== null && tiers !== undefined && tiers.length > 0;

  return (
    // `group/row` lets the number follow the title link's hover and focus: the
    // only link in a row is its title.
    <li className="group/row border-line flex gap-3.5 border-b py-4 md:gap-4 md:py-7">
      <span
        aria-hidden="true"
        className={cn(
          'font-display text-13 md:text-15 group-has-[a:hover]/row:bg-accent group-has-[a:focus-visible]/row:bg-accent flex size-7 shrink-0 items-center justify-center rounded-full font-extrabold text-white transition-colors md:size-8.5',
          highlight ? 'bg-accent' : 'bg-ink'
        )}
      >
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        {/* A long price (the audit's) wraps under the title instead of pushing past the column. */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 md:flex-col md:items-start md:gap-1">
          <Heading level={3} size="sm">
            <Link
              href={servicePath(slug)}
              className="hover:text-accent focus-visible:outline-accent transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              {title}
            </Link>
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

export const PackagesGrid = ({ heading, intro, services, note, cta }: PackagesGridBlock) => (
  <Section heading={heading} intro={intro}>
    <div className="flex flex-col gap-5">
      <ol className="border-line grid border-t md:grid-cols-[repeat(auto-fit,minmax(280px,1fr))] md:gap-x-8">
        {populated<Service>(services).map((service, index) => (
          <PackageRow key={service.id} service={service} number={index + 1} />
        ))}
      </ol>
      {note ? (
        <Text size="caption" tone="muted">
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
