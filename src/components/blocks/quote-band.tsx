/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Phone } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { RichText } from '@/components/ui/rich-text';
import { toTelHref } from '@/lib/phone';
import { QUOTE_PATH } from '@/lib/routes';
import type { QuoteBandBlock } from '@/payload-types';

interface QuoteBandProps extends QuoteBandBlock {
  /** The phone number from Site settings, as displayed. The Call button dials it. */
  phone: string;
  /** The public email from Site settings. */
  email: string;
}

/**
 * The quote band: for a visitor a package does not fit, three ways to say
 * what they want. It stands flush under the packages' paper band, in the
 * hero's navy with its glow and rings, and ends on a straight edge. It has
 * no heading: the owner's sentence leads it, then the white button to the
 * quote form, the outlined Call button behind its handset, and the public
 * email. On a phone the two buttons are stacked at full width with the
 * email under them; from md up the three share a row.
 *
 * The handset is the lighter orange, the one that reads where the band's
 * glow lightens the navy. Every link takes the white focus outline, the
 * only one that shows on the band.
 */
export const QuoteBand = ({ sentence, phone, email }: QuoteBandProps) => (
  <section aria-label="Request a quote" className="bg-ink band-glow band-rings text-white">
    <Container className="flex flex-col gap-5 py-8 md:gap-7 md:py-14">
      <RichText
        data={sentence}
        className="text-17 max-w-none leading-normal text-white md:max-w-[62ch] md:text-xl md:leading-[1.55]"
      />
      <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-x-4 md:gap-y-3">
        <Button href={QUOTE_PATH} variant="white" size="lg">
          Request a quote
        </Button>
        <Button href={toTelHref(phone)} variant="on-ink" size="lg">
          <Phone aria-hidden="true" size={18} className="text-orange-light shrink-0" />
          {/* One inline box, so the button's flex layout keeps the space before the number a screen reader is told. */}
          <span>
            Call<span className="sr-only"> {phone}</span>
          </span>
        </Button>
        <p className="text-ink-soft text-15 md:text-17 md:ml-1">
          or email us at{' '}
          <a
            href={`mailto:${email}`}
            className="font-semibold text-white underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {email}
          </a>
        </p>
      </div>
    </Container>
  </section>
);
