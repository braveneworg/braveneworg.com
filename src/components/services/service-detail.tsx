import { CtaBanner } from '@/components/blocks/cta-banner';
import { Section } from '@/components/blocks/section';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { AUDIT_BANNER, AUDIT_CTA } from '@/lib/audit-cta';
import type { Service } from '@/payload-types';

interface ServiceDetailProps {
  service: Service;
}

const Price = ({ title, price, tiers }: Pick<Service, 'title' | 'price' | 'tiers'>) =>
  tiers && tiers.length > 0 ? (
    <ul aria-label={`${title} tiers`} className="flex flex-col gap-2">
      {tiers.map(({ name, price: tierPrice, details }) => (
        <li key={name} className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-semibold">{name}</span>
          <span className="font-display text-accent text-2xl font-extrabold">{tierPrice}</span>
          {details ? <span className="text-muted">{details}</span> : null}
        </li>
      ))}
    </ul>
  ) : (
    <p className="font-display text-accent text-3xl font-extrabold">{price}</p>
  );

export const ServiceDetail = ({ service }: ServiceDetailProps) => {
  const { title, summary, included, whoFor, timeline } = service;

  return (
    <>
      <section className="border-line border-b py-14 sm:py-20">
        <Container className="flex max-w-3xl flex-col items-start gap-6">
          <Heading level={1} size="display">
            {title}
          </Heading>
          <Price {...service} />
          <Badge>{timeline}</Badge>
          <Text size="lead" tone="muted">
            {summary}
          </Text>
          <Button href={AUDIT_CTA.href} size="lg">
            {AUDIT_CTA.label}
          </Button>
        </Container>
      </section>
      {included && included.length > 0 ? (
        <Section heading="What's included">
          <ul aria-label="What's included" className="grid gap-3 sm:grid-cols-2">
            {included.map(({ item }) => (
              <li key={item} className="border-accent text-ink border-l-4 pl-4">
                {item}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {whoFor ? (
        <Section heading="Who it's for" tone="tint">
          <Text className="max-w-2xl">{whoFor}</Text>
        </Section>
      ) : null}
      <CtaBanner {...AUDIT_BANNER} />
    </>
  );
};
