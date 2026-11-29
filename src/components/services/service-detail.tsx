/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CtaBanner } from '@/components/blocks/cta-banner';
import { Section } from '@/components/blocks/section';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';
import { AUDIT_BANNER, AUDIT_CTA } from '@/lib/audit-cta';
import type { Service } from '@/payload-types';

interface ServiceDetailProps {
  service: Service;
}

/** The price and timeline on one line, as in the design's package rows; a plan with tiers lists them instead. */
const Price = ({ title, price, timeline, tiers }: Pick<Service, 'title' | 'price' | 'timeline' | 'tiers'>) =>
  tiers && tiers.length > 0 ? (
    <ul aria-label={`${title} tiers`} className="text-17 flex flex-col gap-1.5 md:text-lg">
      {tiers.map(({ name, price: tierPrice, details }) => (
        <li key={name} className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-semibold">{name}</span>
          <span className="font-semibold">{tierPrice}</span>
          {details ? <span className="text-ink-soft">{details}</span> : null}
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-17 font-semibold md:text-lg">
      {price} · {timeline}
    </p>
  );

/** One package: its band, what is included, who it is for, and the audit band. */
export const ServiceDetail = ({ service }: ServiceDetailProps) => {
  const { title, summary, included, whoFor } = service;

  return (
    <>
      <section className="bg-ink text-white">
        <Container className="flex flex-col items-start pt-9 pb-8 md:pt-14 md:pb-18">
          <Heading level={1} size="display" className="text-white md:max-w-[15ch]">
            {title}
          </Heading>
          <div className="mt-4 md:mt-5">
            <Price {...service} />
          </div>
          <Text size="lead" className="text-ink-soft mt-4 md:mt-5 md:max-w-[48ch]">
            {summary}
          </Text>
          <Button href={AUDIT_CTA.href} size="lg" className="mt-6 md:mt-7">
            {AUDIT_CTA.label}
          </Button>
        </Container>
      </section>
      {included && included.length > 0 ? (
        <Section heading="What's included">
          <ul aria-label="What's included" className="grid gap-3 sm:grid-cols-2">
            {included.map(({ item }) => (
              <li key={item} className="bg-tint text-ink rounded-lg px-4 py-3">
                {item}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {whoFor ? (
        <Section heading="Who it's for">
          <Text className="max-w-2xl">{whoFor}</Text>
        </Section>
      ) : null}
      <CtaBanner {...AUDIT_BANNER} />
    </>
  );
};
