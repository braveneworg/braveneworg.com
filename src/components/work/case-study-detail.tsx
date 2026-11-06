import { CtaBanner } from '@/components/blocks/cta-banner';
import { Section } from '@/components/blocks/section';
import { Testimonials } from '@/components/blocks/testimonials';
import { MediaImage } from '@/components/media-image';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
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

const Intro = ({ title, client, summary, website, heroImage }: CaseStudy) => (
  <section className="border-line border-b py-14 sm:py-20">
    <Container className="grid items-center gap-10 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <p className="font-display text-accent font-bold">{client}</p>
        <Heading level={1} size="display">
          {title}
        </Heading>
        <Text size="lead" tone="muted">
          {summary}
        </Text>
        {website ? (
          <a href={website} className="text-accent font-semibold underline underline-offset-4">
            Visit {new URL(website).hostname}
          </a>
        ) : null}
      </div>
      {typeof heroImage === 'object' && heroImage !== null ? (
        <MediaImage
          media={heroImage}
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
          className="h-auto w-full rounded-lg"
        />
      ) : (
        // TODO: before/after screenshots pending from the client.
        <ImagePlaceholder label="Before and after on a phone" aspect="video" />
      )}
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
        <Section heading="What was built" tone="tint">
          <ul aria-label="What was built" className="grid gap-3 sm:grid-cols-2">
            {built.map(({ item }) => (
              <li key={item} className="border-accent text-ink border-l-4 pl-4">
                {item}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Metrics metrics={metrics} />
      <Testimonials blockType="testimonials" heading="In their words" testimonials={testimonials} />
      {content ? (
        <section className="py-12 sm:py-16">
          <Container>
            <RichText data={content} />
          </Container>
        </section>
      ) : null}
      <CtaBanner {...AUDIT_BANNER} />
    </>
  );
};
