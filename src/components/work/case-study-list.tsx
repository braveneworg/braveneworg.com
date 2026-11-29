/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Section } from '@/components/blocks/section';
import { BrowserFrame } from '@/components/ui/browser-frame';
import { Heading } from '@/components/ui/heading';
import { HeadingLink } from '@/components/ui/heading-link';
import { LiveSiteLink } from '@/components/ui/live-site-link';
import { Text } from '@/components/ui/text';
import { caseStudyPath } from '@/lib/routes';
import { cn } from '@/lib/utils';
import type { CaseStudy } from '@/payload-types';

interface CaseStudyListProps {
  caseStudies: CaseStudy[];
}

/**
 * Owner rule for this page (2026-11-15): a link under a heading is blue and
 * underlined at rest, and loses the underline under the pointer. The heading
 * links follow the later rule for every page (`HeadingLink`): blue, underlined
 * only under the pointer, closed by an arrow.
 */
const LINK =
  'text-accent hover:text-accent-deep focus-visible:outline-accent underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2';

// The window's width: the whole column on a phone, five parts in eleven of the row from md, six from lg.
const WINDOW_SIZES = '(min-width: 1280px) 624px, (min-width: 1024px) 50vw, (min-width: 768px) 42vw, calc(100vw - 40px)';

/**
 * The Work page's list: one row to a case study, between hairlines. The site
 * stands on a desktop in a browser window, beside the heading that links the
 * case study, the summary, the link that reads on and the site's address. On
 * a phone the window stands over the text.
 */
export const CaseStudyList = ({ caseStudies }: CaseStudyListProps) => (
  <Section heading="Case studies">
    {caseStudies.length > 0 ? (
      <ul className="border-line divide-line divide-y border-y">
        {caseStudies.map(({ id, title, slug, summary, website, desktopImage }, index) => {
          const href = caseStudyPath(slug);

          return (
            <li
              key={id}
              className="grid gap-5 py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center md:gap-12 md:py-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14"
            >
              {/* The picture opens the case study too. The heading is the link a keyboard and a screen reader meet. */}
              <Link href={href} aria-hidden="true" tabIndex={-1} className="group block">
                <BrowserFrame
                  image={desktopImage}
                  // TODO: the desktop screenshot is pending until one is uploaded in the admin.
                  placeholder="Desktop screenshot"
                  sizes={WINDOW_SIZES}
                  // The first window is above the fold on a desktop.
                  priority={index === 0}
                  className="group-hover:border-accent"
                />
              </Link>
              <div className="flex min-w-0 flex-col items-start gap-2.5 md:gap-4">
                <Heading level={3} size="feature">
                  <HeadingLink href={href}>{title}</HeadingLink>
                </Heading>
                <Text tone="muted" className="max-w-[52ch]">
                  {summary}
                </Text>
                {/* The case study link, then the live site link, in the order the case-study band gives them. */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
                  <Link
                    href={href}
                    className={cn(LINK, 'text-15 inline-flex min-h-6 items-center gap-1 font-semibold')}
                  >
                    {/* One inline box, so the flex layout keeps the spaces around the screen-reader text. */}
                    <span>
                      Read the <span className="sr-only">{title} </span>case study
                    </span>
                    <ArrowRight aria-hidden="true" size={16} className="shrink-0" />
                  </Link>
                  <LiveSiteLink website={website} globe className={LINK} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    ) : (
      <Text tone="muted">Case studies are on their way.</Text>
    )}
  </Section>
);
