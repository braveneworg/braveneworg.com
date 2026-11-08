import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components';

import type { AuditEmailRequest } from '@/lib/validation/audit-request';

/** To the requester: the business plan's promise for the Website Audit. */
export const AuditConfirmationEmail = ({ businessName, websiteUrl, contactName }: AuditEmailRequest) => (
  <Html lang="en">
    <Head />
    <Preview>We have your website audit request</Preview>
    <Body>
      <Container>
        <Heading as="h1">We have your request</Heading>
        <Text>Hi {contactName},</Text>
        <Text>
          Thanks for asking for a website audit for {businessName}. You will get a recorded video of {websiteUrl} within
          2 business days: mobile experience, speed, accessibility, local SEO, and one clear fix list.
        </Text>
        <Text>Brave New Org</Text>
      </Container>
    </Body>
  </Html>
);
