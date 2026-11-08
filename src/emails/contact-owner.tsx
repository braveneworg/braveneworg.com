import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';

import type { ContactMessage } from '@/lib/validation/contact-message';

const Row = ({ label, value }: { label: string; value: string | undefined }) => (
  <Text>
    <strong>{label}:</strong> {value || 'not given'}
  </Text>
);

/** To the owner: a contact message, every field, ready to reply to. The one copy there is. */
export const ContactOwnerEmail = ({ name, email, phone, message }: ContactMessage) => (
  <Html lang="en">
    <Head />
    <Preview>New contact message from {name}</Preview>
    <Body>
      <Container>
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
      </Container>
    </Body>
  </Html>
);
