import { useId } from 'react';

import Link from 'next/link';

import { MediaImage } from '@/components/media-image';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { Text } from '@/components/ui/text';
import { caseStudyPath } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { CaseStudyTeaserBlock } from '@/payload-types';

// The design's phone slot: 96px wide on a phone, 200px from md up.
const SLOT = 'w-24 shrink-0 rounded-lg md:w-50 md:rounded-3xl';

/**
 * The design's bordered card: the block heading is its eyebrow, then the
 * phone screenshot beside the client, the summary and a link to the full
 * case study. On a phone the eyebrow spans the card; from md up it sits over
 * the text, with the screenshot centred beside both.
 */
export const CaseStudyTeaser = ({ heading, caseStudy }: CaseStudyTeaserBlock) => {
  const headingId = useId();

  if (typeof caseStudy !== 'object') {
    return null;
  }

  const { client, slug, summary, heroImage } = caseStudy;

  return (
    <section aria-labelledby={headingId} className="pt-7 md:pt-18">
      <Container>
        <div className="border-line grid grid-cols-[auto_1fr] gap-x-3.5 gap-y-2.5 rounded-lg border p-5 md:items-center md:gap-x-10 md:gap-y-3 md:rounded-[10px] md:p-10">
          <h2
            id={headingId}
            className="text-accent md:text-13 col-span-2 text-xs font-semibold tracking-[0.08em] uppercase md:col-span-1 md:col-start-2 md:row-start-1 md:self-end"
          >
            {heading}
          </h2>
          <div className="row-start-2 md:row-span-2 md:row-start-1">
            {typeof heroImage === 'object' && heroImage !== null ? (
              <div className={cn(SLOT, 'border-line-dashed aspect-[5/9] overflow-hidden border-2')}>
                <MediaImage
                  media={heroImage}
                  sizes="(min-width: 768px) 200px, 96px"
                  className="size-full object-cover object-top"
                />
              </div>
            ) : (
              // TODO: the phone screenshot is pending from the client.
              <ImagePlaceholder
                label="Phone screenshot"
                aspect="phone"
                className={cn(SLOT, 'md:text-13 text-[11px]')}
              />
            )}
          </div>
          <div className="col-start-2 row-start-2 flex flex-col items-start md:self-start">
            <Heading level={3} size="feature">
              {client}
            </Heading>
            <Text size="small" tone="muted" className="md:text-17 mt-1.5 md:mt-3 md:max-w-[52ch]">
              {summary}
            </Text>
            {/* A text link on a phone, the design's navy button from md up. */}
            <Link
              href={caseStudyPath(slug)}
              className="text-accent hover:text-accent-deep focus-visible:outline-accent md:bg-ink md:text-15 md:hover:bg-accent mt-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 md:mt-5 md:inline-flex md:min-h-12 md:items-center md:rounded-md md:px-5.5 md:text-white md:hover:text-white"
            >
              {/* One inline box, so the flex layout from md up keeps the spaces between the words. */}
              <span>
                Read the <span className="sr-only">{client} </span>case study
                <span aria-hidden="true" className="md:hidden">
                  {' '}
                  →
                </span>
              </span>
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
};
