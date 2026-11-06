import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';

import type { AuditEmailRequest } from '@/lib/validation/audit-request';

const Row = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <Text>
    <strong>{label}:</strong> {value || 'not given'}
  </Text>
);

/** To the owner: a new request, every field, ready to reply to. */
export const AuditOwnerEmail = ({
  businessName,
  websiteUrl,
  contactName,
  email,
  phone,
  message,
}: AuditEmailRequest) => (
  <Html lang="en">
    <Head />
    <Preview>New audit request from {businessName}</Preview>
    <Body>
      <Container>
        <Heading as="h1">New audit request</Heading>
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
