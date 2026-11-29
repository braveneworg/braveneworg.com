/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useId } from 'react';

import Link from 'next/link';

import { MediaImage } from '@/components/media-image';
import { BlockIcon } from '@/components/ui/block-icon';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { ImagePlaceholder } from '@/components/ui/image-placeholder';
import { LiveSiteLink } from '@/components/ui/live-site-link';
import { Text } from '@/components/ui/text';
import { caseStudyPath } from '@/lib/routes';
import type { CaseStudyTeaserBlock } from '@/payload-types';

// The design's phone: 120 × 240 on a phone, 240 × 480 from md up.
const SLOT = 'aspect-[1/2] w-full';

/**
 * The chosen board's band: full-bleed paper between hairlines, with the
 * phone screenshot lifted over its top edge, then the block heading as the
 * eyebrow behind its glyph, the client, the summary, a link to the full
 * case study and the live site link. The phone stands beside the text at every width.
 */
export const CaseStudyTeaser = ({ heading, icon, caseStudy }: CaseStudyTeaserBlock) => {
  const headingId = useId();

  if (typeof caseStudy !== 'object') {
    return null;
  }

  const { client, slug, summary, website, heroImage } = caseStudy;

  return (
    <section aria-labelledby={headingId} className="bg-paper border-line mt-22 border-y pb-6 md:mt-32 md:pb-14">
      <Container className="flex items-end gap-4 md:gap-12">
        {/* Lifted over the band's top edge: a white frame with the design's shadow. */}
        <div className="shadow-lift -mt-14 w-30 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-white md:-mt-16 md:w-60 md:rounded-[30px] md:border-[6px]">
          {typeof heroImage === 'object' && heroImage !== null ? (
            <div className={SLOT}>
              <MediaImage
                media={heroImage}
                sizes="(min-width: 768px) 240px, 120px"
                className="size-full object-cover object-top"
              />
            </div>
          ) : (
            // TODO: the phone screenshot is pending from the client.
            <ImagePlaceholder
              label="Phone screenshot"
              aspect="phone"
              className={`${SLOT} md:text-13 rounded-none border-0 text-[11px]`}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col items-start pt-5 md:pt-14">
          <h2
            id={headingId}
            className="text-orange-deep md:text-13 flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] uppercase md:gap-2"
          >
            <BlockIcon name={icon} size={14} className="md:size-4" />
            {heading}
          </h2>
          <Heading level={3} size="feature" className="mt-2 md:mt-3">
            {client}
          </Heading>
          <Text size="small" tone="muted" className="md:text-17 mt-1.5 md:mt-3 md:max-w-[52ch]">
            {summary}
          </Text>
          {/* The case study link, then the live site link: the phone is lifted over the band's edge, so its caption stands here. */}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 md:mt-5">
            {/* A text link on a phone, the design's navy button from md up. */}
            <Link
              href={caseStudyPath(slug)}
              className="text-accent hover:text-accent-deep focus-visible:outline-accent md:bg-ink md:text-15 md:hover:bg-accent text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 md:inline-flex md:min-h-12 md:items-center md:rounded-md md:px-5.5 md:text-white md:hover:text-white"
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
            <LiveSiteLink
              website={website}
              className="text-accent hover:text-accent-deep focus-visible:outline-accent md:text-15 text-sm"
            />
          </div>
        </div>
      </Container>
    </section>
  );
};
