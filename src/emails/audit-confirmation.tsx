import { Body, Container, Head, Heading, Html, Link, Preview, Text } from '@react-email/components';

import { formatUsd } from '@/lib/format-usd';
import type { AuditEmailRequest } from '@/lib/validation/audit-request';

interface AuditConfirmationEmailProps extends AuditEmailRequest {
  /** The request's pay page, the one way back to the payment after this tab closes. */
  payUrl: string;
  /** The audit's price in US dollars. */
  amount: number;
}

/** To the requester: the request is in, and the two-day clock starts when it is paid. */
export const AuditConfirmationEmail = ({
  businessName,
  websiteUrl,
  contactName,
  payUrl,
  amount,
}: AuditConfirmationEmailProps) => (
  <Html lang="en">
    <Head />
    <Preview>We have your website audit request. Pay to confirm it.</Preview>
    <Body>
      <Container>
        <Heading as="h1">We have your request</Heading>
        <Text>Hi {contactName},</Text>
        <Text>
          Thanks for asking for a website audit for {businessName}. Your request is in. Pay {formatUsd(amount)} to
          confirm it: <Link href={payUrl}>{payUrl}</Link>
        </Text>
        <Text>
          Once paid, you will get a recorded video of {websiteUrl} within 2 business days: mobile experience, speed,
          accessibility, local SEO, and one clear fix list.
        </Text>
        <Text>Brave New Org, LLC</Text>
      </Container>
    </Body>
  </Html>
);
