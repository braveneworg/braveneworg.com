/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useId, useState } from 'react';

import { Button } from '@payloadcms/ui';

import { businessDay } from '@/lib/business-day';
import type { RecordedMethod } from '@/lib/invoicing';
import type { InvoicingActionInput } from '@/lib/validation/invoicing';

import styles from './document-actions.module.css';

/**
 * What `DocumentActions` asks the owner before it acts: a yes or no before
 * anything that cannot be taken back, the address to send again to, and how
 * and when a payment arrived. Each is drawn inline, never a browser dialog.
 */

/** The document the panel stands in, as the admin's form describes it. */
export interface Subject {
  kind: 'invoice' | 'estimate';
  id: string;
  number: string;
  clientEmail: string;
}

export interface Runner {
  run: (input: InvoicingActionInput) => void;
  pending: boolean;
}

/** The ways money arrives outside Stripe, as the owner chooses among them. A payment by Stripe is the webhook's. */
const METHODS: readonly { value: RecordedMethod; label: string }[] = [
  { value: 'check', label: 'Check' },
  { value: 'bank-transfer', label: 'Bank transfer' },
  { value: 'cash', label: 'Cash' },
];

interface ConfirmProps extends Pick<Runner, 'pending'> {
  question: string;
  yes: string;
  no: string;
  onYes: () => void;
  onNo: () => void;
}

/** A question the owner answers before anything that cannot be taken back. Inline, never a browser dialog. */
export const Confirm = ({ question, yes, no, onYes, onNo, pending }: ConfirmProps) => (
  <>
    <p className={styles.words}>{question}</p>
    <div className={styles.row}>
      <Button onClick={onYes} disabled={pending}>
        {yes}
      </Button>
      <Button buttonStyle="secondary" onClick={onNo} disabled={pending}>
        {no}
      </Button>
    </div>
  </>
);

interface AskProps extends Runner {
  subject: Subject;
  onClose: () => void;
}

/** Send again: the same document, to the address it has or one the owner corrects. */
export const SendAgain = ({ subject: { kind, id, clientEmail }, run, pending, onClose }: AskProps) => {
  const [email, setEmail] = useState(clientEmail);
  const inputId = useId();

  return (
    <div className={styles.row}>
      <div className={styles.field}>
        <label htmlFor={inputId}>Send to</label>
        <input id={inputId} type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      <Button onClick={() => run({ action: 'send-again', kind, id, email })} disabled={pending}>
        Send again
      </Button>
      <Button buttonStyle="secondary" onClick={onClose} disabled={pending}>
        Not now
      </Button>
    </div>
  );
};

/** Record a payment that arrived outside Stripe: how it came, and the day. */
export const RecordPayment = ({ subject: { id, number }, run, pending, onClose }: AskProps) => {
  const [method, setMethod] = useState<RecordedMethod>('check');
  const [day, setDay] = useState(() => businessDay(new Date()));
  const methodId = useId();
  const dayId = useId();

  return (
    <>
      <p className={styles.words}>
        For money that arrived outside Stripe. It marks {number} paid, stops its page asking for payment and emails the
        client a receipt.
      </p>
      <div className={styles.row}>
        <div className={styles.field}>
          <label htmlFor={methodId}>How it came</label>
          <select
            id={methodId}
            value={method}
            onChange={(event) => setMethod(METHODS.find(({ value }) => value === event.target.value)?.value ?? method)}
          >
            {METHODS.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor={dayId}>Date it arrived</label>
          <input id={dayId} type="date" value={day} onChange={(event) => setDay(event.target.value)} />
        </div>
        <Button onClick={() => run({ action: 'record-payment', id, method, day })} disabled={pending}>
          Record payment
        </Button>
        <Button buttonStyle="secondary" onClick={onClose} disabled={pending}>
          Not now
        </Button>
      </div>
    </>
  );
};
