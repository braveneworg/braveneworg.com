import { randomBytes } from 'node:crypto';

import type {
  ArrayField,
  DateField,
  EmailField,
  FieldAccess,
  FieldHook,
  NamedGroupField,
  NumberField,
  NumberFieldSingleValidation,
  SelectField,
  TextField,
  UIField,
} from 'payload';

import {
  estimateNumber,
  FIRST_NUMBER,
  invoiceNumber,
  type InvoiceStatus,
  isWholeCents,
  standingOf,
  statusName,
  totalOf,
} from '@/lib/invoicing';
import { PAY_TOKEN_BYTES } from '@/lib/validation/audit-payment';
import type { DocumentNumber } from '@/payload-types';

/**
 * The fields an invoice and an estimate share, and the two rules about who
 * may write them. Field access is what holds a document fixed: Payload asks
 * it for the admin, REST and GraphQL alike, and the site's own services
 * write past it.
 */

interface FieldWriteAccess {
  create?: FieldAccess;
  update?: FieldAccess;
}

const never: FieldAccess = () => false;

/** Written only by the site's services (the number, the token, the status, what sending and paying stamp). */
export const serviceOnly: FieldWriteAccess = { create: never, update: never };

/** A document is fixed once it is sent: the owner writes these while it is a draft, and never after. */
export const draftOnly: FieldWriteAccess = {
  update: ({ doc }) => ((doc as { status?: string } | undefined)?.status ?? 'draft') === 'draft',
};

export type DocumentKind = 'invoice' | 'estimate';

/**
 * The actions panel that opens an invoice's or an estimate's form: send,
 * send again, cancel, duplicate, record a payment, make an invoice. A sent
 * document is closed to the form around it, so the panel is how the owner
 * changes one. The component reads which collection it stands in.
 */
export const actionsField = (): UIField => ({
  name: 'actions',
  type: 'ui',
  admin: { components: { Field: '@/components/admin/document-actions#DocumentActions' } },
});

/** The global that holds the next number of each run. */
export const DOCUMENT_NUMBERS = 'document-numbers';

/** The counter as it is read: a run nobody has taken a number from yet may not be stored. */
type NumberRuns = Partial<Pick<DocumentNumber, 'nextInvoice' | 'nextEstimate'>>;

/** A run: where its next number is read, how the one after is written, and how a number reads. */
interface NumberRun {
  next: (runs: NumberRuns) => number;
  moved: (next: number) => NumberRuns;
  write: (count: number) => string;
}

const INVOICE_RUN: NumberRun = {
  next: ({ nextInvoice }) => nextInvoice ?? FIRST_NUMBER,
  moved: (nextInvoice) => ({ nextInvoice }),
  write: invoiceNumber,
};

const ESTIMATE_RUN: NumberRun = {
  next: ({ nextEstimate }) => nextEstimate ?? FIRST_NUMBER,
  moved: (nextEstimate) => ({ nextEstimate }),
  write: estimateNumber,
};

/**
 * Gives a new document the next number of its run and moves the run on. The
 * counter is stored, never worked out from the documents that exist, so a
 * deleted draft leaves a gap and no number is used twice. It is read and
 * written with the save's own request: where the database has transactions,
 * a save that fails gives its number back.
 */
const takeNumber =
  (kind: DocumentKind): FieldHook =>
  async ({ operation, value, req }) => {
    if (operation !== 'create') {
      return value;
    }

    const { next, moved, write } = kind === 'invoice' ? INVOICE_RUN : ESTIMATE_RUN;
    const runs: NumberRuns = await req.payload.findGlobal({ slug: DOCUMENT_NUMBERS, overrideAccess: true, req });
    const count = next(runs);

    await req.payload.updateGlobal({ slug: DOCUMENT_NUMBERS, data: moved(count + 1), overrideAccess: true, req });

    return write(count);
  };

/** The invoice number or the estimate number: given when the draft is created, never changed. */
export const numberField = (kind: DocumentKind): TextField => ({
  name: 'number',
  type: 'text',
  unique: true,
  index: true,
  access: serviceOnly,
  hooks: { beforeChange: [takeNumber(kind)] },
  admin: { readOnly: true, description: 'Given when the draft is first saved. Never changed and never used again.' },
});

const issueToken: FieldHook = ({ operation, value }) =>
  operation === 'create' ? randomBytes(PAY_TOKEN_BYTES).toString('hex') : value;

/** The key to the page the client reads: random, never the document id, and only ever in the emailed link. */
export const tokenField = (): TextField => ({
  name: 'token',
  type: 'text',
  index: true,
  access: serviceOnly,
  hooks: { beforeChange: [issueToken] },
  admin: { hidden: true },
});

/** The client: the name as it should read under "Bill to", and where the document is sent. No list of clients. */
export const clientFields = (): [TextField, EmailField] => [
  {
    name: 'clientName',
    type: 'text',
    required: true,
    label: 'Bill to',
    access: draftOnly,
    admin: { description: 'The person or business, as it should read on the document.' },
  },
  {
    name: 'clientEmail',
    type: 'email',
    required: true,
    label: 'Client’s email',
    access: draftOnly,
    admin: { description: 'Where the document is sent.' },
  },
];

const COST = 'Enter the cost in US dollars, like 1200 or 1200.50.';
const HOURS = 'Enter hours to two decimal places, like 2.25.';

const validateCost: NumberFieldSingleValidation = (value) => (typeof value === 'number' && isWholeCents(value)) || COST;

/** Hours to two decimal places are counted as cents are. */
const validateTimeSpent: NumberFieldSingleValidation = (value) =>
  value === null || value === undefined || (typeof value === 'number' && isWholeCents(value)) || HOURS;

/**
 * The line items: what was done and what it costs. The owner types each
 * cost; it is never worked out from the time spent, which is the owner's own
 * record and never reaches the client.
 */
export const lineItemsField = (): ArrayField => ({
  name: 'lineItems',
  type: 'array',
  required: true,
  minRows: 1,
  labels: { singular: 'Line item', plural: 'Line items' },
  access: draftOnly,
  fields: [
    { name: 'description', type: 'textarea', required: true, label: 'What was done' },
    {
      name: 'amount',
      type: 'number',
      required: true,
      label: 'Cost',
      min: 0,
      validate: validateCost,
      admin: { step: 0.01, description: 'US dollars, no symbol or commas.' },
    },
    {
      name: 'timeSpent',
      type: 'number',
      min: 0,
      validate: validateTimeSpent,
      admin: { step: 0.25, description: 'Hours, for your own record. The client is never shown it.' },
    },
  ],
});

const readTotal: FieldHook = ({ data }) => totalOf(data?.lineItems);

/** The total, for the admin: the sum of the line items' costs, before any promo code. */
export const totalField = (): NumberField => ({
  name: 'total',
  type: 'number',
  virtual: true,
  admin: { position: 'sidebar', readOnly: true, description: 'US dollars: the costs of the line items, added.' },
  hooks: { afterRead: [readTotal] },
});

/**
 * The status as it is stored. Only the site's services move it on, and the
 * owner reads the standing instead, which also says Overdue.
 */
export const statusField = (statuses: readonly InvoiceStatus[]): SelectField => ({
  name: 'status',
  type: 'select',
  required: true,
  defaultValue: 'draft',
  access: serviceOnly,
  options: statuses.map((value) => ({ label: statusName(value), value })),
  admin: { hidden: true },
});

const readStanding: FieldHook = ({ data }) => standingOf(data ?? {}, new Date());

/** Where the document stands, for the admin's list: its status, or Overdue. */
export const standingField = (): TextField => ({
  name: 'standing',
  type: 'text',
  virtual: true,
  label: 'Status',
  admin: { position: 'sidebar', readOnly: true },
  hooks: { afterRead: [readStanding] },
});

/** The day the owner first sent the document. Sending again never moves it. */
export const dateSentField = (): DateField => ({
  name: 'dateSent',
  type: 'date',
  access: serviceOnly,
  admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayOnly' } },
});

/**
 * Who the document is from, copied from Site settings when it is sent: a
 * later change there never alters a sent document.
 */
export const fromField = (): NamedGroupField => ({
  name: 'from',
  type: 'group',
  access: serviceOnly,
  admin: { description: 'Copied from Site settings when the document is sent.' },
  fields: [
    { name: 'businessName', type: 'text', admin: { readOnly: true } },
    { name: 'ownerName', type: 'text', admin: { readOnly: true } },
    { name: 'phone', type: 'text', admin: { readOnly: true } },
    { name: 'email', type: 'text', admin: { readOnly: true } },
  ],
});
