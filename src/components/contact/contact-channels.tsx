/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PhoneLink } from '@/components/ui/phone-link';

interface ContactChannelsProps {
  /** The public email from Site settings. */
  email: string;
  /** As displayed, e.g. "(919) 555-0100". */
  phone: string;
}

const LINK =
  'text-ink decoration-line focus-visible:outline-accent font-semibold underline underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2';

/** The other two ways to reach the owner, beside the form: the public email and the phone. */
export const ContactChannels = ({ email, phone }: ContactChannelsProps) => (
  <section aria-labelledby="contact-channels-heading" className="flex flex-col gap-2">
    <h2 id="contact-channels-heading" className="font-display text-ink text-lg font-bold">
      Or reach us directly
    </h2>
    <p>
      Email{' '}
      <a href={`mailto:${email}`} className={LINK}>
        {email}
      </a>
    </p>
    <p>
      Call <PhoneLink phone={phone} className={LINK} />
    </p>
  </section>
);
