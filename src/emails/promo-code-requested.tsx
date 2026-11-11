import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components';

import type { OfferedCode } from '@/lib/services/PromoCodeService';

interface PromoCodeRequestedEmailProps extends OfferedCode {
  /** The address the code was sent to. */
  email: string;
}

/** To the owner: who asked for a code and which one they got, for follow-up if it goes unused. The one record there is. */
export const PromoCodeRequestedEmail = ({ email, code, percent }: PromoCodeRequestedEmailProps) => (
  <Html lang="en">
    <Head />
    <Preview>Promo code requested by {email}</Preview>
    <Body>
      <Container>
        <Heading as="h1">Promo code requested</Heading>
        <Text>
          {email} asked for a promo code and was sent {code} ({percent}% off right now).
        </Text>
        <Text>
          Reply to this email to reach them. If the code goes unused, this is the address to follow up with. This email
          is the only record: nothing is kept in the admin.
        </Text>
      </Container>
    </Body>
  </Html>
);
