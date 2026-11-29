/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Button, Column, Row, Section, Text } from '@react-email/components';
import type { ReactNode } from 'react';

import { formatUsdExact } from '@/lib/format-usd';
import type { DocumentLine, Sender } from '@/lib/invoice-view';
import type { StoredPromo } from '@/lib/promo-code';

// The Blueprint tokens the shell uses, for the parts an invoice and an
// estimate share. Inline, as every email's styles are.
const INK = '#0b2545';
const ACCENT = '#1d5fd6';
const MUTED = '#3b4b66';
const LINE = '#d5deec';

const LABEL = {
  color: MUTED,
  fontSize: '12px',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  margin: '0 0 4px',
} as const;
const PLAIN = { margin: 0, fontSize: '15px', lineHeight: '1.5' } as const;
const STRONG = { ...PLAIN, fontWeight: 700 } as const;
const HALF = { width: '50%', verticalAlign: 'top' } as const;
const AMOUNT = { width: '120px', textAlign: 'right', verticalAlign: 'top' } as const;
const RULE = { borderTop: `1px solid ${LINE}` } as const;
const CELL = { ...PLAIN, padding: '10px 0' } as const;
const SUM_CELL = { ...STRONG, padding: '12px 0 0', fontSize: '17px' } as const;
const BUTTON = {
  backgroundColor: ACCENT,
  color: '#ffffff',
  borderRadius: '6px',
  padding: '13px 22px',
  fontSize: '16px',
  fontWeight: 700,
  textDecoration: 'none',
} as const;

interface PartiesProps {
  from: Sender;
  clientName: string;
  /** What the client's side is headed: "Bill to" on an invoice, "Prepared for" on an estimate. */
  clientLabel: string;
}

/** Who the document is from and who it is for, side by side. */
export const Parties = ({ from, clientName, clientLabel }: PartiesProps) => (
  <Section style={{ margin: '8px 0 20px' }}>
    <Row>
      <Column style={HALF}>
        <Text style={LABEL}>From</Text>
        <Text style={STRONG}>{from.businessName}</Text>
        <Text style={PLAIN}>{from.ownerName}</Text>
        <Text style={PLAIN}>{from.phone}</Text>
        <Text style={PLAIN}>{from.email}</Text>
      </Column>
      <Column style={HALF}>
        <Text style={LABEL}>{clientLabel}</Text>
        <Text style={STRONG}>{clientName}</Text>
      </Column>
    </Row>
  </Section>
);

interface DatesProps {
  /** Each a label and a day already written out. */
  dates: { label: string; day: string }[];
}

/** The document's days, each under its label. */
export const Dates = ({ dates }: DatesProps) => (
  <Section style={{ margin: '0 0 20px' }}>
    <Row>
      {dates.map(({ label, day }) => (
        <Column key={label} style={HALF}>
          <Text style={LABEL}>{label}</Text>
          <Text style={PLAIN}>{day}</Text>
        </Column>
      ))}
    </Row>
  </Section>
);

interface LinesProps {
  lineItems: DocumentLine[];
  /** "Total" on an invoice, "Estimated total" on an estimate. */
  totalLabel: string;
  total: number;
  /** The promo code an invoice took, with what is owed after it. */
  discount?: { promo: StoredPromo; amountOwed: number };
}

/**
 * The line items and what they come to: one row a line, the total closing
 * the list, and, where an invoice took a promo code, the discount and the
 * amount owed after it.
 */
export const Lines = ({ lineItems, totalLabel, total, discount }: LinesProps) => (
  <Section style={{ margin: '0 0 20px', color: INK }}>
    {lineItems.map(({ key, description, amount }) => (
      <Row key={key} style={RULE}>
        <Column style={{ verticalAlign: 'top' }}>
          <Text style={CELL}>{description}</Text>
        </Column>
        <Column style={AMOUNT}>
          <Text style={CELL}>{formatUsdExact(amount)}</Text>
        </Column>
      </Row>
    ))}
    <Row style={{ borderTop: `2px solid ${INK}` }}>
      <Column>
        <Text style={discount ? { ...STRONG, padding: '12px 0 0' } : SUM_CELL}>{totalLabel}</Text>
      </Column>
      <Column style={AMOUNT}>
        <Text style={discount ? { ...STRONG, padding: '12px 0 0' } : SUM_CELL}>{formatUsdExact(total)}</Text>
      </Column>
    </Row>
    {discount ? (
      <>
        <Row>
          <Column>
            <Text style={{ ...PLAIN, padding: '6px 0 0' }}>
              Promo code {discount.promo.code}, {discount.promo.percent}% off
            </Text>
          </Column>
          <Column style={AMOUNT}>
            <Text style={{ ...PLAIN, padding: '6px 0 0' }}>−{formatUsdExact(total - discount.amountOwed)}</Text>
          </Column>
        </Row>
        <Row>
          <Column>
            <Text style={SUM_CELL}>Amount owed</Text>
          </Column>
          <Column style={AMOUNT}>
            <Text style={SUM_CELL}>{formatUsdExact(discount.amountOwed)}</Text>
          </Column>
        </Row>
      </>
    ) : null}
  </Section>
);

interface ActionProps {
  href: string;
  children: ReactNode;
}

/** The one thing the email asks the client to do: open the document's page. Accent blue, as every button but the audit's. */
export const Action = ({ href, children }: ActionProps) => (
  <Section style={{ margin: '4px 0 20px' }}>
    <Button href={href} style={BUTTON}>
      {children}
    </Button>
  </Section>
);
