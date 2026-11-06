import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { populated } from '@/lib/populated';
import { servicePath } from '@/lib/routes';
import type { PackagesGridBlock, Service } from '@/payload-types';

import { Section } from './section';

interface TiersProps {
  title: string;
  tiers: NonNullable<Service['tiers']>;
}

const Tiers = ({ title, tiers }: TiersProps) => (
  <ul aria-label={`${title} tiers`} className="flex flex-col gap-2">
    {tiers.map(({ name, price, details }) => (
      <li key={name} className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-semibold">{name}</span>
        <span className="font-display text-ink font-bold">{price}</span>
        {details ? <span className="text-muted text-sm">{details}</span> : null}
      </li>
    ))}
  </ul>
);

const ServiceCard = ({ title, slug, summary, price, timeline, tiers }: Service) => (
  <Card as="li">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Heading level={3} size="md">
        <Link href={servicePath(slug)} className="hover:text-accent underline-offset-4 hover:underline">
          {title}
        </Link>
      </Heading>
      <Badge>{timeline}</Badge>
    </div>
    {tiers && tiers.length > 0 ? (
      <Tiers title={title} tiers={tiers} />
    ) : (
      <p className="font-display text-accent text-2xl font-extrabold">{price}</p>
    )}
    <Text size="small" tone="muted">
      {summary}
    </Text>
  </Card>
);

export const PackagesGrid = ({ heading, intro, services, cta }: PackagesGridBlock) => (
  <Section heading={heading} intro={intro}>
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {populated<Service>(services).map((service) => (
        <ServiceCard key={service.id} {...service} />
      ))}
    </ul>
    {cta?.href && cta.label ? (
      <div>
        <Button href={cta.href} variant="secondary">
          {cta.label}
        </Button>
      </div>
    ) : null}
  </Section>
);
