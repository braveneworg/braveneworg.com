/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ArrayField, FieldAccess, FieldHook, NumberField, PayloadRequest } from 'payload';

import {
  actionsField,
  clientFields,
  dateSentField,
  draftOnly,
  fromField,
  lineItemsField,
  numberField,
  serviceOnly,
  standingField,
  tokenField,
  totalField,
} from './invoicing';

type AccessArgs = Parameters<FieldAccess>[0];
type HookArgs = Parameters<FieldHook>[0];

/** A hook's arguments, as much of them as the hook under test reads. */
const hookArgs = (args: object): HookArgs => args as unknown as HookArgs;

const req = {} as PayloadRequest;

/** A stand-in for Payload's database: the run's count as it stands once this save has taken its number. */
const payloadCounting = (count: unknown) => {
  const updateOne = vi.fn().mockResolvedValue(count === undefined ? null : { count });

  return { updateOne, req: { payload: { db: { updateOne } } } as unknown as PayloadRequest };
};

const hookOf = (hooks: FieldHook[] | undefined): FieldHook => {
  const [hook] = hooks ?? [];

  if (!hook) {
    throw new Error('The field has no hook');
  }

  return hook;
};

describe('serviceOnly', () => {
  // The site's own services write past the access rules; the admin, REST and GraphQL do not.
  it('lets nobody set or change the field through the admin or the API', () => {
    expect([serviceOnly.create?.({ req } as AccessArgs), serviceOnly.update?.({ req } as AccessArgs)]).toEqual([
      false,
      false,
    ]);
  });
});

describe('draftOnly', () => {
  it('lets a draft be edited', () => {
    expect(draftOnly.update?.({ req, doc: { status: 'draft' } } as AccessArgs)).toBe(true);
  });

  // A document is fixed once it is sent: cancelled and sent again is the only correction.
  it.each(['sent', 'paid', 'cancelled'])('refuses an edit to a %s document', (status) => {
    expect(draftOnly.update?.({ req, doc: { status } } as AccessArgs)).toBe(false);
  });

  it('lets the fields of a document that is not stored yet be filled in', () => {
    expect(draftOnly.update?.({ req } as AccessArgs)).toBe(true);
  });
});

describe('actionsField', () => {
  it('is a field with no data of its own, drawn by the actions panel', () => {
    expect(actionsField()).toEqual({
      name: 'actions',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/document-actions#DocumentActions' } },
    });
  });
});

describe('numberField', () => {
  it('is a unique, indexed text field the owner reads and never types', () => {
    const { name, type, unique, index, access, admin } = numberField('invoice');

    expect({ name, type, unique, index, access, readOnly: admin?.readOnly }).toEqual({
      name: 'number',
      type: 'text',
      unique: true,
      index: true,
      access: serviceOnly,
      readOnly: true,
    });
  });

  const numberOf = (kind: 'invoice' | 'estimate', request: PayloadRequest): unknown =>
    hookOf(numberField(kind).hooks?.beforeChange)({ operation: 'create', req: request } as HookArgs);

  // Both runs start at 1001: the first number a run gives is its count of one.
  it('gives the first invoice INV-1001', async () => {
    expect(await numberOf('invoice', payloadCounting(1).req)).toBe('INV-1001');
  });

  it('gives a new invoice the next number of the invoice run', async () => {
    expect(await numberOf('invoice', payloadCounting(5).req)).toBe('INV-1005');
  });

  it('gives a new estimate the next number of a run of its own', async () => {
    expect(await numberOf('estimate', payloadCounting(2).req)).toBe('EST-1002');
  });

  // Two drafts saved in the same moment must not be given one number. The count is moved on and read back in one
  // step by the database, never read and then written, and the first number of a run creates its count.
  it('takes its number from the run in one step of the database', async () => {
    const { req: request, updateOne } = payloadCounting(5);

    await numberOf('estimate', request);

    expect(updateOne.mock.calls).toEqual([
      [
        {
          collection: 'document-numbers',
          where: { run: { equals: 'estimate' } },
          data: { count: { $inc: 1 } },
          options: { upsert: true },
        },
      ],
    ]);
  });

  // Outside the save's own transaction, on purpose: two saves in one moment would otherwise collide on the run.
  // A save that fails after this leaves a gap, which a number run may have; a number given twice it may not.
  it('counts outside the save’s transaction', async () => {
    const { req: request, updateOne } = payloadCounting(5);

    await numberOf('invoice', request);

    expect(updateOne.mock.calls[0]?.[0]).not.toHaveProperty('req');
  });

  it.each([undefined, 'five', 0])('fails the save rather than give a number when the run answers %j', async (count) => {
    await expect(numberOf('invoice', payloadCounting(count).req)).rejects.toThrow('The invoice run gave no number');
  });

  it('never changes the number of a stored document', async () => {
    const { req: request, updateOne } = payloadCounting(4);
    const number = await hookOf(numberField('invoice').hooks?.beforeChange)({
      operation: 'update',
      value: 'INV-1001',
      req: request,
    } as HookArgs);

    expect({ number, counted: updateOne.mock.calls.length }).toEqual({ number: 'INV-1001', counted: 0 });
  });
});

describe('tokenField', () => {
  it('is hidden, indexed and written only by the site', () => {
    const { name, type, index, access, admin } = tokenField();

    expect({ name, type, index, access, hidden: admin?.hidden }).toEqual({
      name: 'token',
      type: 'text',
      index: true,
      access: serviceOnly,
      hidden: true,
    });
  });

  // 32 random bytes as hex: the key to the client's page, never the document id.
  it('gives a new document a token of 64 hex characters', () => {
    const token = hookOf(tokenField().hooks?.beforeChange)({ operation: 'create' } as HookArgs);

    expect(token).toEqual(expect.stringMatching(/^[a-f0-9]{64}$/));
  });

  it('gives every document a token of its own', () => {
    const issue = hookOf(tokenField().hooks?.beforeChange);

    expect(issue({ operation: 'create' } as HookArgs)).not.toBe(issue({ operation: 'create' } as HookArgs));
  });

  it('keeps the token of a stored document', () => {
    expect(hookOf(tokenField().hooks?.beforeChange)({ operation: 'update', value: 'abc' } as HookArgs)).toBe('abc');
  });
});

describe('clientFields', () => {
  it('are the name under "Bill to" and the address the document is sent to, both required', () => {
    expect(clientFields().map(({ name, type, required, label }) => [name, type, required, label])).toEqual([
      ['clientName', 'text', true, 'Bill to'],
      ['clientEmail', 'email', true, 'Client’s email'],
    ]);
  });

  it('are fixed once the document is sent', () => {
    expect(clientFields().map(({ access }) => access)).toEqual([draftOnly, draftOnly]);
  });
});

describe('lineItemsField', () => {
  const lineItems = (): ArrayField => lineItemsField();
  const subField = (name: string) => lineItems().fields.find((field) => 'name' in field && field.name === name);
  /** A sub-field's validator, called with a value as Payload calls it. */
  const validate = (name: string, value: unknown): unknown =>
    ((subField(name) as NumberField).validate as (value: unknown, options: object) => unknown)(value, {});

  it('is a list of at least one line, fixed once the document is sent', () => {
    const { name, type, required, minRows, access } = lineItems();

    expect({ name, type, required, minRows, access }).toEqual({
      name: 'lineItems',
      type: 'array',
      required: true,
      minRows: 1,
      access: draftOnly,
    });
  });

  it('holds what was done, what it costs and the time spent on it', () => {
    expect(
      lineItems().fields.map((field) =>
        'name' in field ? [field.name, field.type, 'required' in field && Boolean(field.required)] : []
      )
    ).toEqual([
      ['description', 'textarea', true],
      ['amount', 'number', true],
      ['timeSpent', 'number', false],
    ]);
  });

  it('takes a cost in dollars and cents', () => {
    expect(validate('amount', 1200.5)).toBe(true);
  });

  it.each([-5, 19.999, null, undefined])('refuses a cost of %s', (value) => {
    expect(validate('amount', value)).toBe('Enter the cost in US dollars, like 1200 or 1200.50.');
  });

  it('takes time spent in hours to two decimal places, or none at all', () => {
    expect([2.25, null, undefined].map((value) => validate('timeSpent', value))).toEqual([true, true, true]);
  });

  it.each([-1, 2.255])('refuses time spent of %s', (value) => {
    expect(validate('timeSpent', value)).toBe('Enter hours to two decimal places, like 2.25.');
  });

  // The business plan: no hourly work on this brand. The owner is told the client never sees it.
  it('tells the owner the time spent is never shown to the client', () => {
    expect((subField('timeSpent') as NumberField).admin?.description).toBe(
      'Hours, for your own record. The client is never shown it.'
    );
  });
});

describe('totalField', () => {
  it('is worked out from the line items on every read, never stored', () => {
    const { name, type, virtual, admin, hooks } = totalField();
    const total = hookOf(hooks?.afterRead)(hookArgs({ data: { lineItems: [{ amount: 1200 }, { amount: 300.5 }] } }));

    expect({ name, type, virtual, readOnly: admin?.readOnly, total }).toEqual({
      name: 'total',
      type: 'number',
      virtual: true,
      readOnly: true,
      total: 1500.5,
    });
  });
});

describe('standingField', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T15:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('is worked out on every read, never stored', () => {
    const { name, type, virtual, admin } = standingField();

    expect({ name, type, virtual, readOnly: admin?.readOnly }).toEqual({
      name: 'standing',
      type: 'text',
      virtual: true,
      readOnly: true,
    });
  });

  it('says a sent invoice past its date due is overdue', () => {
    const standing = hookOf(standingField().hooks?.afterRead)(
      hookArgs({ data: { status: 'sent', dateDue: '2026-12-04T12:00:00.000Z' } })
    );

    expect(standing).toBe('Overdue');
  });

  it('says a document with no data yet is a draft', () => {
    expect(hookOf(standingField().hooks?.afterRead)({} as HookArgs)).toBe('Draft');
  });
});

describe('dateSentField', () => {
  it('is stamped by the site and read by the owner', () => {
    const { name, type, access, admin } = dateSentField();

    expect({ name, type, access, readOnly: admin?.readOnly }).toEqual({
      name: 'dateSent',
      type: 'date',
      access: serviceOnly,
      readOnly: true,
    });
  });
});

describe('fromField', () => {
  // Copied from Site settings when the document is sent, so a later change there never alters a sent document.
  it('holds the business name, the owner’s name, the phone and the email as they were when it was sent', () => {
    const { name, type, access, fields } = fromField();

    expect({ name, type, access, fields: fields.map((field) => ('name' in field ? field.name : '')) }).toEqual({
      name: 'from',
      type: 'group',
      access: serviceOnly,
      fields: ['businessName', 'ownerName', 'phone', 'email'],
    });
  });
});
