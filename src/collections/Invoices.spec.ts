/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type {
  Access,
  DateField,
  Field,
  FieldHook,
  GroupField,
  RelationshipField,
  SelectField,
  TextField,
  TextFieldValidation,
} from 'payload';

import { draftOnly, serviceOnly } from '@/lib/fields/invoicing';

import { Invoices } from './Invoices';

const fieldNamed = (name: string): Field | undefined =>
  Invoices.fields.find((field) => 'name' in field && field.name === name);

const namesIn = (group: GroupField): string[] => group.fields.map((field) => ('name' in field ? field.name : ''));

type AccessArgs = Parameters<Access>[0];

const admin = { req: { user: { id: '1' } } } as AccessArgs;
const visitor = { req: { user: null } } as AccessArgs;

describe('Invoices collection', () => {
  it('has the expected slug and the owner’s names for it', () => {
    expect({ slug: Invoices.slug, labels: Invoices.labels }).toEqual({
      slug: 'invoices',
      labels: { singular: 'Invoice', plural: 'Invoices' },
    });
  });

  it('is titled by its number and lists who it bills, its total, where it stands and when it is due', () => {
    expect({ title: Invoices.admin?.useAsTitle, columns: Invoices.admin?.defaultColumns }).toEqual({
      title: 'number',
      columns: ['number', 'clientName', 'total', 'standing', 'dateDue'],
    });
  });

  it('lists the newest invoice first', () => {
    expect(Invoices.defaultSort).toBe('-createdAt');
  });

  // The client reads an invoice through its token, on the site's own page. Nothing is public through the API.
  it('is closed to everyone without an admin session', () => {
    const { read, create, update } = Invoices.access ?? {};

    expect([read, create, update].map((access) => [access?.(admin), access?.(visitor)])).toEqual([
      [true, false],
      [true, false],
      [true, false],
    ]);
  });

  // A sent invoice is withdrawn by cancelling it, and its page stays. Only a draft is ever deleted.
  it('lets an admin delete a draft and nothing else', () => {
    expect([Invoices.access?.delete?.(admin), Invoices.access?.delete?.(visitor)]).toEqual([
      { status: { equals: 'draft' } },
      false,
    ]);
  });

  // Payload's own Duplicate would copy the dates, the payment and the promo code of a sent invoice.
  it('leaves duplicating to the site’s own action', () => {
    expect(Invoices.disableDuplicate).toBe(true);
  });

  it('holds its fields in the order the owner fills them in', () => {
    expect(Invoices.fields.map((field) => ('name' in field ? field.name : ''))).toEqual([
      'actions',
      'number',
      'token',
      'clientName',
      'clientEmail',
      'lineItems',
      'dateDue',
      'promoCode',
      'status',
      'standing',
      'total',
      'dateSent',
      'estimate',
      'promo',
      'payment',
      'from',
    ]);
  });
});

describe('Invoices status', () => {
  it('starts as a draft and is moved on only by the site', () => {
    const { type, defaultValue, required, access, options, admin: fieldAdmin } = fieldNamed('status') as SelectField;

    expect({ type, defaultValue, required, access, options, hidden: fieldAdmin?.hidden }).toEqual({
      type: 'select',
      defaultValue: 'draft',
      required: true,
      access: serviceOnly,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Sent', value: 'sent' },
        { label: 'Paid', value: 'paid' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
      // The owner reads the standing, which also says Overdue.
      hidden: true,
    });
  });
});

describe('Invoices date due', () => {
  it('is a day the owner may set while the invoice is a draft', () => {
    const { type, access, admin: fieldAdmin } = fieldNamed('dateDue') as DateField;

    expect({ type, access, picker: fieldAdmin?.date?.pickerAppearance }).toEqual({
      type: 'date',
      access: draftOnly,
      picker: 'dayOnly',
    });
  });

  it('tells the owner what an empty one means', () => {
    expect((fieldNamed('dateDue') as DateField).admin?.description).toBe(
      'Leave empty for seven days after the invoice is sent.'
    );
  });
});

describe('Invoices promo code', () => {
  const promoCode = (): TextField => fieldNamed('promoCode') as TextField;
  const validate = (value: unknown): unknown =>
    (promoCode().validate as TextFieldValidation)(value as string, {} as Parameters<TextFieldValidation>[1]);

  it('is the code the owner places on a draft', () => {
    const { type, access, required } = promoCode();

    expect({ type, access, required }).toEqual({ type: 'text', access: draftOnly, required: undefined });
  });

  it('is stored the way the audit form reads a code', () => {
    const [normalise] = promoCode().hooks?.beforeValidate ?? [];

    expect((normalise as FieldHook)({ value: 'tw-kwt mc' } as Parameters<FieldHook>[0])).toBe('TWKWTMC');
  });

  it('leaves an empty field empty', () => {
    const [normalise] = promoCode().hooks?.beforeValidate ?? [];

    expect((normalise as FieldHook)({ value: undefined } as Parameters<FieldHook>[0])).toBeUndefined();
  });

  it.each(['', null, undefined, 'TWKWTMC'])('takes %j: no code, or one shaped like a code', (value) => {
    expect(validate(value)).toBe(true);
  });

  it('refuses letters that could never be a code', () => {
    expect(validate('SAVE')).toBe('Six to 32 letters and digits, as on the Promo codes list. Leave empty for no code.');
  });
});

describe('Invoices redemption', () => {
  it('holds the code the invoice took and the percent it fixed, written only by the site', () => {
    const promo = fieldNamed('promo') as GroupField;

    expect({ type: promo.type, access: promo.access, fields: namesIn(promo) }).toEqual({
      type: 'group',
      access: serviceOnly,
      fields: ['code', 'percent'],
    });
  });
});

describe('Invoices payment', () => {
  it('holds how and when the money arrived, written only by the site', () => {
    const payment = fieldNamed('payment') as GroupField;

    expect({ type: payment.type, access: payment.access, fields: namesIn(payment) }).toEqual({
      type: 'group',
      access: serviceOnly,
      fields: ['method', 'paidAt', 'amount', 'checkoutSessionId', 'paymentIntentId', 'customerId'],
    });
  });

  it('names Stripe and the three ways the owner records by hand', () => {
    const payment = fieldNamed('payment') as GroupField;
    const method = payment.fields.find((field) => 'name' in field && field.name === 'method') as SelectField;

    expect(method.options).toEqual([
      { label: 'Stripe', value: 'stripe' },
      { label: 'Check', value: 'check' },
      { label: 'Bank transfer', value: 'bank-transfer' },
      { label: 'Cash', value: 'cash' },
    ]);
  });
});

describe('Invoices estimate', () => {
  it('names the estimate the invoice was made from, set only by the site', () => {
    const { type, relationTo, access } = fieldNamed('estimate') as RelationshipField;

    expect({ type, relationTo, access }).toEqual({
      type: 'relationship',
      relationTo: 'estimates',
      access: serviceOnly,
    });
  });
});

describe('Invoices actions', () => {
  // A sent document is closed to the form, so the panel's buttons are how the owner sends, cancels and so on.
  it('opens the form with the actions panel, drawn by the site’s own component', () => {
    expect(fieldNamed('actions')).toMatchObject({
      type: 'ui',
      admin: { components: { Field: '@/components/admin/document-actions#DocumentActions' } },
    });
  });
});

describe('Invoices preview', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.example.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // The Preview button opens the page the client will read. A draft's page answers only to a signed-in admin.
  it('opens the invoice page for the document', () => {
    const preview = Invoices.admin?.preview as (doc: Record<string, unknown>) => string | null;

    expect(preview({ token: 'a'.repeat(64) })).toBe(`https://www.example.com/invoice/${'a'.repeat(64)}`);
  });

  it('opens a path on the same site when no server URL is set', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', undefined);

    const preview = Invoices.admin?.preview as (doc: Record<string, unknown>) => string | null;

    expect(preview({ token: 'a'.repeat(64) })).toBe(`/invoice/${'a'.repeat(64)}`);
  });

  it('has nothing to open before the draft is first saved', () => {
    const preview = Invoices.admin?.preview as (doc: Record<string, unknown>) => string | null;

    expect(preview({})).toBeNull();
  });
});
