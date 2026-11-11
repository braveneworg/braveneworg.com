import { Body, Container, Head, Heading, Html, Preview, Text } from '@react-email/components';

import type { OfferedCode } from '@/lib/services/PromoCodeService';

/** The code's own line: large, spaced and in a monospace face, so it reads on a phone and types in without a mistake. */
const CODE_STYLE = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  fontSize: '40px',
  fontWeight: 700,
  letterSpacing: '0.12em',
  lineHeight: '1.2',
  margin: '8px 0 24px',
} as const;

/** To the visitor who asked for a code: the code, labelled and large, and what it takes off today. */
export const PromoCodeEmail = ({ code, percent, tiered }: OfferedCode) => (
  <Html lang="en">
    <Head />
    <Preview>Your promo code: {code}</Preview>
    <Body>
      <Container>
        <Heading as="h1">Your promo code</Heading>
        <Text style={CODE_STYLE}>{code}</Text>
        <Text>
          Right now it takes {percent}% off the website audit.
          {tiered ? ' The discount steps down as the code is used, so the sooner you use it, the more it saves.' : ''}
        </Text>
        <Text>
          Enter it in the promo code field when you request your website audit, press Apply, and the price updates
          before you send the request.
        </Text>
        <Text>Brave New Org</Text>
      </Container>
    </Body>
  </Html>
);
