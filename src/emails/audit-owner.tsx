import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';

import { formatUsd } from '@/lib/format-usd';
import type { NamedPromo } from '@/lib/services/EmailService';
import type { AuditEmailRequest } from '@/lib/validation/audit-request';

import { withPromo } from './with-promo';

interface AuditOwnerEmailProps extends AuditEmailRequest {
  /** False for a request that came in without the Turnstile check. */
  captchaVerified: boolean;
  /** The price the request was stored with, in US dollars, which the requester has not paid yet. */
  amount: number;
  promo?: NamedPromo;
}

const Row = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <Text>
    <strong>{label}:</strong> {value || 'not given'}
  </Text>
);

/** To the owner: a new, unpaid request, every field, ready to reply to, flagged when unverified. */
export const AuditOwnerEmail = ({
  businessName,
  websiteUrl,
  contactName,
  email,
  phone,
  message,
  captchaVerified,
  amount,
  promo,
}: AuditOwnerEmailProps) => (
  <Html lang="en">
    <Head />
    <Preview>New audit request from {businessName}</Preview>
    <Body>
      <Container>
        <Heading as="h1">New audit request</Heading>
        {captchaVerified ? null : (
          <Text>
            <strong>Captcha not verified:</strong> this request came in without the Turnstile check (JavaScript was off,
            or a script left it out). The requester was not emailed. Check the details before replying.
          </Text>
        )}
        <Text>
          <strong>Not paid yet.</strong> The requester has a link to pay {withPromo(formatUsd(amount), promo)}; you will
          get another email when the payment lands. Until then this is a lead to call, not a video to record.
        </Text>
        <Section>
          <Row label="Business" value={businessName} />
          <Row label="Website" value={websiteUrl} />
          <Row label="Name" value={contactName} />
          <Row label="Email" value={email} />
          <Row label="Phone" value={phone} />
          <Row label="What's bothering them" value={message} />
        </Section>
        <Text>Reply to this email to answer {contactName} directly. The request is also in the admin.</Text>
      </Container>
    </Body>
  </Html>
);
