/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { type ReactNode, useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import { Button, useConfig, useDocumentInfo, useFormFields, useFormModified } from '@payloadcms/ui';

import { runInvoicingAction } from '@/lib/actions/invoicing';
import { actionsOpenTo, type OwnerAction } from '@/lib/document-lifecycle';
import type { InvoicingResult } from '@/lib/services/InvoicingService';
import type { InvoicingActionInput } from '@/lib/validation/invoicing';

import styles from './document-actions.module.css';
import { Confirm, RecordPayment, type Runner, SendAgain, type Subject } from './document-questions';

/** Which of the panel's questions is open. One at a time. */
type Open = 'send' | 'send-again' | 'record-payment' | 'cancel' | null;

const asText = (value: unknown): string => (typeof value === 'string' ? value : '');

interface StageProps extends Runner {
  subject: Subject;
  /** What the lifecycle opens to the document as it stands. */
  offered: readonly OwnerAction[];
  open: Open;
  setOpen: (open: Open) => void;
}

/** A draft: the one thing to do is send it, and what is sent is the saved draft, never unsaved edits. */
const Draft = ({ subject: { kind, id, number, clientEmail }, run, pending, open, setOpen }: StageProps) => {
  const modified = useFormModified();

  return open === 'send' ? (
    <Confirm
      question={`Send ${number} to ${clientEmail}? Once sent it cannot be edited, only cancelled and sent again under a new number.`}
      yes="Send it"
      no="Not yet"
      onYes={() => run({ action: 'send', kind, id })}
      onNo={() => setOpen(null)}
      pending={pending}
    />
  ) : (
    <>
      <div className={styles.row}>
        <Button onClick={() => setOpen('send')} disabled={pending || modified}>
          Send…
        </Button>
      </div>
      {modified ? <p className={styles.words}>Save your changes first: what is sent is the saved draft.</p> : null}
    </>
  );
};

/** A sent document: send it again or cancel it; an invoice also takes a payment, an estimate gives an invoice. */
const Sent = ({ subject, offered, run, pending, open, setOpen }: StageProps) => {
  const { kind, id, number } = subject;
  const close = (): void => setOpen(null);

  switch (open) {
    case 'send-again':
      return <SendAgain subject={subject} run={run} pending={pending} onClose={close} />;
    case 'record-payment':
      return <RecordPayment subject={subject} run={run} pending={pending} onClose={close} />;
    case 'cancel':
      return (
        <Confirm
          question={`Cancel ${number}? Its page will say it was cancelled, and its number is never used again. This cannot be undone.`}
          yes="Cancel it"
          no="Keep it"
          onYes={() => run({ action: 'cancel', kind, id })}
          onNo={close}
          pending={pending}
        />
      );
    default:
      return (
        <div className={styles.row}>
          {offered.includes('send-again') ? (
            <Button buttonStyle="secondary" onClick={() => setOpen('send-again')} disabled={pending}>
              Send again…
            </Button>
          ) : null}
          {offered.includes('record-payment') ? (
            <Button onClick={() => setOpen('record-payment')} disabled={pending}>
              Record a payment…
            </Button>
          ) : null}
          {offered.includes('invoice-from-estimate') ? (
            <Button onClick={() => run({ action: 'invoice-from-estimate', id })} disabled={pending}>
              Make an invoice from it
            </Button>
          ) : null}
          {offered.includes('cancel') ? (
            <Button buttonStyle="secondary" onClick={() => setOpen('cancel')} disabled={pending}>
              Cancel…
            </Button>
          ) : null}
        </div>
      );
  }
};

/**
 * What the panel offers a document: whatever the lifecycle opens to it
 * (`src/lib/document-lifecycle.ts`), and nothing of its own deciding. The
 * server refuses by the same table.
 */
const Stage = (props: StageProps & { status: string }): ReactNode => {
  const { status, subject, offered, run, pending } = props;

  if (offered.includes('send')) {
    return <Draft {...props} />;
  }

  if (offered.includes('duplicate')) {
    return (
      <div className={styles.row}>
        <Button onClick={() => run({ action: 'duplicate', kind: subject.kind, id: subject.id })} disabled={pending}>
          Duplicate as a new draft
        </Button>
      </div>
    );
  }

  if (offered.length > 0) {
    return <Sent {...props} />;
  }

  return status === 'paid' && subject.kind === 'invoice' ? (
    <p className={styles.words}>{subject.number} is paid. There is nothing more to do here.</p>
  ) : null;
};

/**
 * The actions of an invoice or an estimate, in the Payload admin: send,
 * send again, cancel, duplicate, record a payment, make an invoice from an
 * estimate. A sent document cannot be edited in the form around this panel,
 * so these buttons are the only things that change one. Which are offered
 * is the lifecycle's to say, and each goes
 * through the one Server Action, which checks the session and the rule
 * again. Anything that cannot be taken back asks first, inline. After an
 * action the document is drawn again, whatever the answer: a refusal may
 * still have changed it (sent, but the email failed). A new draft is opened.
 */
export const DocumentActions = () => {
  const { id, collectionSlug } = useDocumentInfo();
  const status = useFormFields(([fields]) => asText(fields.status?.value));
  const number = useFormFields(([fields]) => asText(fields.number?.value));
  const clientEmail = useFormFields(([fields]) => asText(fields.clientEmail?.value));
  const {
    config: {
      routes: { admin },
    },
  } = useConfig();
  const { refresh, push } = useRouter();
  const [open, setOpen] = useState<Open>(null);
  const [result, setResult] = useState<InvoicingResult | undefined>(undefined);
  const [pending, startTransition] = useTransition();

  if (!id) {
    return (
      <div className={styles.panel}>
        <p className={styles.words}>Save this draft to give it a number. Then preview it and send it from here.</p>
      </div>
    );
  }

  const run = (input: InvoicingActionInput): void =>
    startTransition(async () => {
      const answer = await runInvoicingAction(input);

      setResult(answer);
      setOpen(null);

      if (answer.ok && answer.open) {
        push(`${admin}/collections/${answer.open.collection}/${answer.open.id}`);
      } else {
        refresh();
      }
    });

  const subject: Subject = {
    kind: collectionSlug === 'estimates' ? 'estimate' : 'invoice',
    id: String(id),
    number,
    clientEmail,
  };

  return (
    <div className={styles.panel}>
      <Stage
        status={status}
        subject={subject}
        offered={actionsOpenTo(subject.kind, status)}
        run={run}
        pending={pending}
        open={open}
        setOpen={setOpen}
      />
      {result ? (
        <p role={result.ok ? 'status' : 'alert'} className={result.ok ? styles.result : styles.refusal}>
          {result.message}
        </p>
      ) : null}
    </div>
  );
};
