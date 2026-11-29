/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PhoneLink } from '@/components/ui/phone-link';

interface OtherChannelsProps {
  /** The public email from Site settings. */
  email: string;
  /** The phone number as displayed. */
  phone: string;
}

const ALERT_LINK = 'underline underline-offset-4 hover:decoration-current';

/**
 * Said after a lead form's error, in the same alert: the two other ways to
 * reach the owner, for a visitor the form has just failed.
 */
export const OtherChannels = ({ email, phone }: OtherChannelsProps) => (
  <>
    You can also email{' '}
    <a href={`mailto:${email}`} className={ALERT_LINK}>
      {email}
    </a>{' '}
    or call <PhoneLink phone={phone} className={ALERT_LINK} />.
  </>
);
