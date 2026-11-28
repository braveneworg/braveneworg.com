/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Body, Container, Head, Hr, Html, Img, Link, Preview, Section, Text } from '@react-email/components';
import type { ReactNode } from 'react';

import { absoluteUrl } from '@/lib/seo/metadata';

interface EmailShellProps {
  /** The inbox preview line. */
  preview: string;
  children: ReactNode;
}

// Email clients read inline styles and little else, so this is the second
// place in the app with them (the first is the Open Graph card). The values
// are the Blueprint tokens from `globals.css`; the fonts fall back to the
// system where the site's are not installed.
const FONT_TEXT = "'IBM Plex Sans', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const NAVY = '#0b2545';
const INK = '#0b2545';
const MUTED = '#3b4b66';
const PAPER = '#f4f7fc';
const LINE = '#d5deec';
/** `orange`: the letterhead rule on navy. */
const ORANGE = '#f97316';
/** `ink-line`: the hairline under the site header. */
const INK_LINE = '#4a6a99';

const BODY = { margin: 0, padding: '24px 0', backgroundColor: PAPER, fontFamily: FONT_TEXT, color: INK } as const;
const FRAME = { width: '100%', maxWidth: '600px', margin: '0 auto' } as const;
// The site header's letterhead rule: 3px of the orange across the top of the band, square-cornered as the header
// is (a rounded corner would taper the rule), with the header's hairline under it.
const HEADER = {
  backgroundColor: NAVY,
  padding: '18px 32px',
  borderTop: `3px solid ${ORANGE}`,
  borderBottom: `1px solid ${INK_LINE}`,
  borderRadius: 0,
} as const;
const CARD = {
  backgroundColor: '#ffffff',
  padding: '8px 32px 24px',
  borderRadius: '0 0 8px 8px',
  fontSize: '16px',
  lineHeight: '1.6',
} as const;
const FOOTER = { color: MUTED, fontSize: '13px', lineHeight: '1.6', margin: '16px 0 0', textAlign: 'center' } as const;
const FOOTER_LINK = { color: MUTED, textDecoration: 'underline' } as const;

/** The 528×120 PNG shown at 264×60: the 60px header mark and the name, white for the navy band. */
const LOGO = { path: '/imgs/email-logo.png', width: 264, height: 60 } as const;

/**
 * The one branded shell every email wears: the header's navy band, under the
 * orange letterhead rule, with the mark and the name, a white card for the
 * message, and the legal name with a way back to the site. The mark and the name are one PNG, since email
 * clients strip SVG; it is fetched from the site by absolute URL.
 */
export const EmailShell = ({ preview, children }: EmailShellProps) => (
  <Html lang="en">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={BODY}>
      <Container style={FRAME}>
        <Section style={HEADER}>
          <Img src={absoluteUrl(LOGO.path)} alt="Brave New Org, LLC" width={LOGO.width} height={LOGO.height} />
        </Section>
        <Section style={CARD}>{children}</Section>
        <Hr style={{ borderColor: LINE, margin: '24px 0 0' }} />
        <Text style={FOOTER}>
          Brave New Org, LLC · Wake Forest, North Carolina ·{' '}
          <Link href={absoluteUrl('/')} style={FOOTER_LINK}>
            www.braveneworg.com
          </Link>
        </Text>
      </Container>
    </Body>
  </Html>
);
