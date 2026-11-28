/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Section, Text } from '@react-email/components';

import type { ContactMessage } from '@/lib/validation/contact-message';

import { EmailShell } from './email-shell';

const Row = ({ label, value }: { label: string; value: string | undefined }) => (
  <Text>
    <strong>{label}:</strong> {value || 'not given'}
  </Text>
);

/** To the owner: a contact message, every field, ready to reply to. The one copy there is. */
export const ContactOwnerEmail = ({ name, email, phone, message }: ContactMessage) => (
  <EmailShell preview={`New contact message from ${name}`}>
    <Heading as="h1">New contact message</Heading>
    <Section>
      <Row label="Name" value={name} />
      <Row label="Email" value={email} />
      <Row label="Phone" value={phone} />
      <Row label="Message" value={message} />
    </Section>
    <Text>
      Reply to this email to answer {name} directly. This email is the only copy: nothing is kept in the admin.
    </Text>
  </EmailShell>
);
