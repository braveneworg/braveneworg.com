import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components';

import { formatUsd } from '@/lib/format-usd';
import type { AuditEmailRequest } from '@/lib/validation/audit-request';

interface AuditPaidEmailProps extends AuditEmailRequest {
  /** What was paid, in US dollars. */
  amount: number;
}

/** To the requester, from the webhook: paid, and the two-day promise in writing. */
export const AuditPaidEmail = ({ businessName, websiteUrl, contactName, amount }: AuditPaidEmailProps) => (
  <Html lang="en">
    <Head />
    <Preview>Your website audit is confirmed</Preview>
    <Body>
      <Container>
        <Heading as="h1">Your audit is confirmed</Heading>
        <Text>Hi {contactName},</Text>
        <Text>
          Your {formatUsd(amount)} payment for the {businessName} website audit went through. You will get a recorded
          video of {websiteUrl} within 2 business days: mobile experience, speed, accessibility, local SEO, and one
          clear fix list.
        </Text>
        <Text>Stripe sends your receipt separately.</Text>
        <Text>Brave New Org, LLC</Text>
      </Container>
    </Body>
  </Html>
);
