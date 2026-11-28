/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Heading, Section, Text } from '@react-email/components';

import { formatUsd } from '@/lib/format-usd';
import type { StoredPromo } from '@/lib/promo-code';
import type { AuditEmailRequest } from '@/lib/validation/audit-request';

import { EmailShell } from './email-shell';
import { withPromo } from './with-promo';

interface AuditPaidOwnerEmailProps extends AuditEmailRequest {
  /** What was paid, in US dollars. */
  amount: number;
  /** When Stripe confirmed it, ISO 8601; the two business days run from here. */
  paidAt: string;
  /** The promo code the request was stored with, when it had one. */
  promo?: StoredPromo;
}

const Row = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <Text>
    <strong>{label}:</strong> {value || 'not given'}
  </Text>
);

const dateInRaleigh = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'full',
  timeStyle: 'short',
  timeZone: 'America/New_York',
});

/**
 * To the owner, from the webhook: a video is now owed. An unpaid request
 * sends no email, so this is the first and only one the owner gets about an
 * audit: every field the requester sent is here.
 */
export const AuditPaidOwnerEmail = ({
  businessName,
  websiteUrl,
  contactName,
  email,
  phone,
  message,
  amount,
  paidAt,
  promo,
}: AuditPaidOwnerEmailProps) => (
  <EmailShell preview={`Paid: record the video for ${businessName}`}>
    <Heading as="h1">Paid: record the video</Heading>
    <Text>
      {businessName} paid {withPromo(formatUsd(amount), promo)} for a website audit of {websiteUrl} on{' '}
      {dateInRaleigh.format(new Date(paidAt))}. The recorded video is due within 2 business days.
    </Text>
    <Section>
      <Row label="Business" value={businessName} />
      <Row label="Website" value={websiteUrl} />
      <Row label="Name" value={contactName} />
      <Row label="Email" value={email} />
      <Row label="Phone" value={phone} />
      <Row label="What’s bothering them" value={message} />
    </Section>
    <Text>Reply to this email to reach {contactName} directly. The payment is on the request in the admin.</Text>
  </EmailShell>
);
