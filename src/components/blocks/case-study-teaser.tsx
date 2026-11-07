import { MediaImage } from '@/components/media-image';
import { Button } from '@/components/ui/button';
import { Heading } from '@/components/ui/heading';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { Text } from '@/components/ui/text';
import { caseStudyPath } from '@/lib/routes';
import type { CaseStudyTeaserBlock } from '@/payload-types';

import { Section } from './section';

export const CaseStudyTeaser = ({ heading, caseStudy }: CaseStudyTeaserBlock) => {
  if (typeof caseStudy !== 'object') {
    return null;
  }

  const { client, slug, summary, built, heroImage } = caseStudy;

  return (
    <Section heading={heading} tone="tint">
      <div className="grid items-center gap-8 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Heading level={3} size="lg">
            {client}
          </Heading>
          <Text>{summary}</Text>
          {built && built.length > 0 ? (
            <ul className="text-ink list-disc pl-5">
              {built.map(({ item }) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          <div>
            <Button href={caseStudyPath(slug)} variant="secondary">
              Read the {client} case study
            </Button>
          </div>
        </div>
        {typeof heroImage === 'object' && heroImage !== null ? (
          <MediaImage media={heroImage} sizes="(min-width: 1024px) 50vw, 100vw" className="h-auto w-full rounded-lg" />
        ) : (
          // TODO: before/after screenshots pending from the client.
          <ImagePlaceholder label="Site screenshot" aspect="video" />
        )}
      </div>
    </Section>
  );
};
