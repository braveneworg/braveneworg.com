/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading } from '@/components/ui/heading';
import { Text } from '@/components/ui/text';

import { WaitlistForm, type WaitlistPrefill } from './waitlist-form';

interface AuditsFullProps {
  /** The owner's heading. Left out inside a dialog, whose title already is it. */
  heading?: string;
  /** The owner's message, from the Audit capacity screen. */
  message: string;
  turnstileSiteKey: string;
  nonce?: string;
  prefill?: WaitlistPrefill;
}

/**
 * What a visitor gets in place of the audit form while audits are full: the
 * owner's wording and the waitlist form. One component for the three places
 * that say it: the audit page, the pay step, and the modal every link to
 * the audit page opens.
 */
export const AuditsFull = ({ heading, message, turnstileSiteKey, nonce, prefill }: AuditsFullProps) => (
  <div className="flex max-w-xl flex-col gap-5">
    {heading ? (
      <Heading level={2} size="md">
        {heading}
      </Heading>
    ) : null}
    <Text tone="muted">{message}</Text>
    <WaitlistForm turnstileSiteKey={turnstileSiteKey} nonce={nonce} prefill={prefill} />
  </div>
);
