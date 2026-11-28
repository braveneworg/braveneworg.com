/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { CtaBanner } from '@/components/blocks/cta-banner';
import { Hero } from '@/components/blocks/hero';
import { Section } from '@/components/blocks/section';
import { Testimonials } from '@/components/blocks/testimonials';
import { Container } from '@/components/ui/container';
import { RichText } from '@/components/ui/rich-text';
import { Text } from '@/components/ui/text';
import { AUDIT_BANNER } from '@/lib/audit-cta';
import type { CaseStudy } from '@/payload-types';

interface CaseStudyDetailProps {
  caseStudy: CaseStudy;
}

const Metrics = ({ metrics }: Pick<CaseStudy, 'metrics'>) =>
  metrics && metrics.length > 0 ? (
    <Section heading="The numbers">
      <table className="w-full max-w-3xl border-collapse text-left">
        <thead>
          <tr className="border-ink border-b-2">
            <th scope="col" className="py-3 pr-4">
              Measure
            </th>
            <th scope="col" className="py-3 pr-4">
              Before
            </th>
            <th scope="col" className="py-3 pr-4">
              After
            </th>
          </tr>
        </thead>
        <tbody>
          {metrics.map(({ label, before, after }) => (
            <tr key={label} className="border-line border-b">
              <th scope="row" className="py-3 pr-4 font-semibold">
                {label}
              </th>
              <td className="text-muted py-3 pr-4">{before ?? '—'}</td>
              <td className="font-display text-ink py-3 pr-4 font-bold">{after}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Section>
  ) : null;

/**
 * The hero of an inner page, made of the case study: the client as eyebrow, the title, the summary, and the phone
 * frame under its live site link. The band ends on the angled edge and the frame hangs past it, as on Services;
 * the screenshot is the subject here, so the phone shows on a phone too.
 */
const Intro = ({ title, client, summary, website, heroImage }: CaseStudy) => (
  <Hero
    blockType="hero"
    eyebrow={`Case study · ${client}`}
    heading={title}
    subheading={summary}
    image={heroImage}
    // TODO: the phone screenshot is pending from the client.
    imagePlaceholder="Phone screenshot"
    imageWebsite={website}
    phoneAtEveryWidth
  />
);

/** The business, what they needed, what was built, numbers, and the owner's words. */
export const CaseStudyDetail = ({ caseStudy }: CaseStudyDetailProps) => {
  const { needs, built, metrics, testimonials, content } = caseStudy;

  return (
    <>
      <Intro {...caseStudy} />
      {needs ? (
        <Section heading="What they needed">
          <Text className="max-w-2xl">{needs}</Text>
        </Section>
      ) : null}
      {built && built.length > 0 ? (
        <Section heading="What was built">
          <ul aria-label="What was built" className="grid gap-3 sm:grid-cols-2">
            {built.map(({ item }) => (
              <li key={item} className="bg-tint text-ink rounded-lg px-4 py-3">
                {item}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Metrics metrics={metrics} />
      <Testimonials blockType="testimonials" heading="In their words" testimonials={testimonials} />
      {content ? (
        <section className="pt-9 md:pt-18">
          <Container>
            <RichText data={content} />
          </Container>
        </section>
      ) : null}
      <CtaBanner {...AUDIT_BANNER} />
    </>
  );
};
