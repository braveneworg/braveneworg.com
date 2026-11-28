/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { AnyLink } from '@/components/ui/any-link';
import { BlockIcon } from '@/components/ui/block-icon';
import { Container } from '@/components/ui/container';
import type { StatRowBlock } from '@/payload-types';

// Underlined in the hairline colour so a linked label reads as one inside the strip.
const LINK =
  'decoration-line focus-visible:outline-accent underline underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2';

/**
 * The chosen board's strip under the hero: each outcome on a hairline, its
 * icon in the darker orange over the value in ink, two across on a phone and as
 * many as fit at 220px from md up. Each value is the description (`dd`) of
 * its label (`dt`), shown value first; a label with an address is a link.
 */
export const StatRow = ({ stats }: StatRowBlock) => (
  // 72px from md up clears the phone that overlaps the hero's angled edge above it.
  <section className="pt-6 md:pt-18">
    <Container>
      <dl className="grid grid-cols-2 gap-x-5 gap-y-5 md:grid-cols-[repeat(auto-fit,minmax(220px,1fr))] md:gap-x-8 md:gap-y-6">
        {stats.map(({ value, label, icon, href }) => (
          <div
            key={label}
            className="border-line flex flex-col-reverse justify-end gap-2 border-t pt-3.5 md:gap-2.5 md:pt-4.5"
          >
            <dt className="text-muted text-13 md:text-15">
              {href ? (
                <AnyLink href={href} className={LINK}>
                  {label}
                </AnyLink>
              ) : (
                label
              )}
            </dt>
            <dd className="font-display text-ink text-26 md:text-34 flex flex-col gap-2 leading-none font-extrabold md:gap-2.5">
              <BlockIcon name={icon} size={20} className="text-orange-deep md:size-5.5" />
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Container>
  </section>
);
