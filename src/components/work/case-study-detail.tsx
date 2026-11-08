import { CtaBanner } from '@/components/blocks/cta-banner';
import { Section } from '@/components/blocks/section';
import { Testimonials } from '@/components/blocks/testimonials';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { PhoneFrame } from '@/components/ui/phone-frame';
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

/** The navy band of the design's hero: the client as eyebrow, the title, the summary and the phone frame. */
const Intro = ({ title, client, summary, website, heroImage }: CaseStudy) => (
  <section className="bg-ink text-white">
    <Container className="flex flex-wrap items-center gap-12 pt-9 pb-8 md:pt-14 md:pb-18">
      <div className="flex min-w-0 flex-1 basis-115 flex-col items-start">
        <p className="text-ink-eyebrow text-13 mb-3.5 font-semibold tracking-[0.08em] uppercase md:mb-4.5 md:text-sm">
          Case study · {client}
        </p>
        <Heading level={1} size="display" className="text-white md:max-w-[15ch]">
          {title}
        </Heading>
        <Text size="lead" className="text-ink-soft mt-4 md:mt-5 md:max-w-[48ch]">
          {summary}
        </Text>
        {website ? (
          <a
            href={website}
            className="hover:decoration-ink-eyebrow mt-6 font-semibold text-white underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:mt-7"
          >
            Visit {new URL(website).hostname}
          </a>
        ) : null}
      </div>
      <div className="flex w-full justify-center md:w-auto md:shrink md:grow-0 md:basis-85">
        {/* TODO: the phone screenshot is pending from the client. */}
        <PhoneFrame image={heroImage} placeholder="Phone screenshot" />
      </div>
    </Container>
  </section>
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
