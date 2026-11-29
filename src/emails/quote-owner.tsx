/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Section, Text } from '@react-email/components';

import { fullName } from '@/lib/full-name';
import type { QuoteEmailRequest } from '@/lib/validation/quote-request';

import { EmailShell } from './email-shell';

const Row = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <Text>
    <strong>{label}:</strong> {value || 'not given'}
  </Text>
);

// What the requester typed, as they typed it: a request can run to 1,500 words in paragraphs of their own.
const AS_TYPED = { whiteSpace: 'pre-wrap' } as const;

/**
 * To the owner: a quote request, every field, ready to reply to. The site
 * sends the requester nothing, so the email says the next move is the
 * owner's and where the request is kept.
 */
export const QuoteOwnerEmail = ({ firstName, lastName, email, phone, website, message }: QuoteEmailRequest) => {
  const name = fullName({ firstName, lastName });

  return (
    <EmailShell preview={`New quote request from ${name}`}>
      <Heading as="h1">New quote request</Heading>
      <Section>
        <Row label="Name" value={name} />
        <Row label="Email" value={email} />
        <Row label="Phone" value={phone} />
        <Row label="Existing website" value={website} />
      </Section>
      <Text>
        <strong>What they want:</strong>
      </Text>
      <Text style={AS_TYPED}>{message}</Text>
      <Text>
        They were sent nothing: reply to this email to answer {firstName} directly. The request is in the admin under
        Quote requests.
      </Text>
    </EmailShell>
  );
};
