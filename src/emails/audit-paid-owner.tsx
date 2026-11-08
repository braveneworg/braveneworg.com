import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';

import { formatUsd } from '@/lib/format-usd';
import type { AuditEmailRequest } from '@/lib/validation/audit-request';

interface AuditPaidOwnerEmailProps extends AuditEmailRequest {
  /** What was paid, in US dollars. */
  amount: number;
  /** When Stripe confirmed it, ISO 8601; the two business days run from here. */
  paidAt: string;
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

/** To the owner, from the webhook: a video is now owed. */
export const AuditPaidOwnerEmail = ({
  businessName,
  websiteUrl,
  contactName,
  email,
  phone,
  amount,
  paidAt,
}: AuditPaidOwnerEmailProps) => (
  <Html lang="en">
    <Head />
    <Preview>Paid: record the video for {businessName}</Preview>
    <Body>
      <Container>
        <Heading as="h1">Paid: record the video</Heading>
        <Text>
          {businessName} paid {formatUsd(amount)} for a website audit of {websiteUrl} on{' '}
          {dateInRaleigh.format(new Date(paidAt))}. The recorded video is due within 2 business days.
        </Text>
        <Section>
          <Row label="Business" value={businessName} />
          <Row label="Website" value={websiteUrl} />
          <Row label="Name" value={contactName} />
          <Row label="Email" value={email} />
          <Row label="Phone" value={phone} />
        </Section>
        <Text>Reply to this email to reach {contactName} directly. The payment is on the request in the admin.</Text>
      </Container>
    </Body>
  </Html>
);
