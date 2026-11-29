/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Text } from '@react-email/components';

import { EmailShell } from './email-shell';

interface WaitlistOwnerEmailProps {
  /** The address that joined the waitlist. */
  email: string;
  phone?: string | null;
  /** True when the address was already waiting and its entry was updated, not added again. */
  repeat: boolean;
}

/**
 * To the owner: someone asked to hear when an audit slot opens. The visitor
 * is sent nothing and nothing reopens on its own, so the email says the next
 * move is the owner's and where the entry is kept.
 */
export const WaitlistOwnerEmail = ({ email, phone, repeat }: WaitlistOwnerEmailProps) => (
  <EmailShell preview={`${email} joined the audit waitlist`}>
    <Heading as="h1">New waitlist entry</Heading>
    <Text>{email} asked to hear when an audit slot opens.</Text>
    <Text>
      <strong>Phone:</strong> {phone || 'not given'}
    </Text>
    {repeat ? <Text>This address was already waiting. Its entry was updated; no second one was added.</Text> : null}
    <Text>
      They were sent nothing: reply to this email to reach them when a slot opens. The entry is in the admin under
      Waitlist entries; set it to Contacted once you have.
    </Text>
  </EmailShell>
);
