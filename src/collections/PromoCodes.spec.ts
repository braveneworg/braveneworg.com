/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { ArrayField, CheckboxField, CollectionAfterChangeHook, Field, FieldHook, TextField } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

import { invoiceRedemptionsOf, PromoCodes, redemptionsOf, SKIP_STANDING } from './PromoCodes';

const fieldNamed = (name: string): Field | undefined =>
  PromoCodes.fields.find((field) => 'name' in field && field.name === name);

const TIERED = [
  { redemptions: 3, percent: 33 },
  { redemptions: 3, percent: 20 },
  { redemptions: 3, percent: 15 },
];

describe('PromoCodes collection', () => {
  // The site reads codes through the Local API with access overridden; the
  // public never lists them, so every operation stays behind the admin login.
  it('is admin-only for every operation', () => {
    expect(PromoCodes.access).toEqual({
      read: authenticated,
      create: authenticated,
      update: authenticated,
      delete: authenticated,
    });
  });

  it('is titled by its code and lists the switches beside it', () => {
    expect({ title: PromoCodes.admin?.useAsTitle, columns: PromoCodes.admin?.defaultColumns }).toEqual({
      title: 'code',
      columns: ['code', 'active', 'offered', 'standing', 'note'],
    });
  });

  it('keeps every code unique', () => {
    const code = fieldNamed('code') as TextField;

    expect({ type: code.type, unique: code.unique, required: code.required }).toEqual({
      type: 'text',
      unique: true,
      required: true,
    });
  });

  // Decision: the on/off switch is the only way a code ends; there is no expiry.
  it('starts every code switched on', () => {
    expect((fieldNamed('active') as CheckboxField).defaultValue).toBe(true);
  });

  it('starts every code not offered on the site', () => {
    expect((fieldNamed('offered') as CheckboxField).defaultValue).toBe(false);
  });

  it('holds a ladder of at least one step, each a count at a percent', () => {
    const ladder = fieldNamed('ladder') as ArrayField;

    expect({
      required: ladder.required,
      minRows: ladder.minRows,
      steps: ladder.fields.map((field) => ('name' in field ? [field.name, field.type] : [])),
    }).toEqual({
      required: true,
      minRows: 1,
      steps: [
        ['redemptions', 'number'],
        ['percent', 'number'],
      ],
    });
  });

  // A free audit cannot be paid for: Stripe refuses a $0 session, and the
  // webhook records only a paid one, so the step stops short of 100.
  it('caps a step at 99 percent', () => {
    const ladder = fieldNamed('ladder') as ArrayField;
    const percent = ladder.fields.find((field) => 'name' in field && field.name === 'percent');

    expect(percent && 'max' in percent ? [percent.min, percent.max] : []).toEqual([1, 99]);
  });

  it('has an owner note that visitors never see', () => {
    expect(fieldNamed('note')?.type).toBe('textarea');
  });
});

describe('PromoCodes code', () => {
  const code = fieldNamed('code') as TextField;
  const validate = (value: unknown): unknown =>
    (code.validate as (value: unknown, options: object) => unknown)(value, {});
  const normalise = (value: unknown): unknown =>
    code.hooks?.beforeValidate?.[0]?.({ value } as Parameters<FieldHook>[0]);

  it('is read the way the form reads it, so the owner may type it in lowercase with spaces', () => {
    expect(normalise('ff kwt mc')).toBe('FFKWTMC');
  });

  it('leaves an empty value for the required check', () => {
    expect(normalise(undefined)).toBeUndefined();
  });

  // The admin knows a code's outline and no more: its shape is the owner's, set where they seed.
  it.each(['FFKWTMC', 'SAVE20', 'A1B2C3D4E5F6'])('accepts %s, which has the outline of a code', (value) => {
    expect(validate(value)).toBe(true);
  });

  it.each(['SAVE', 'SAVE-20', 'save20', 'A'.repeat(33)])('refuses %s, saying what a code is', (value) => {
    expect(validate(value)).toBe('Six to 32 letters and digits.');
  });
});

describe('PromoCodes standing', () => {
  const field = fieldNamed('standing');
  const count = vi.fn();
  const read = async (data: object | undefined): Promise<unknown> => {
    const hook = field && 'hooks' in field ? field.hooks?.afterRead?.[0] : undefined;

    if (!hook) {
      throw new Error('standing has no afterRead hook');
    }

    return hook({ data, req: { payload: { count } }, context } as unknown as Parameters<typeof hook>[0]);
  };
  const context: { skipStanding?: boolean } = {};

  /** Three audit requests and one invoice hold the code, unless a test says otherwise. */
  const holding = (requests: number, invoices: number): void => {
    count.mockImplementation(async ({ collection }: { collection: string }) => ({
      totalDocs: collection === 'invoices' ? invoices : requests,
    }));
  };

  beforeEach(() => {
    holding(3, 1);
    context.skipStanding = false;
  });

  // The owner needs to see where a code is on its ladder without counting
  // requests by hand; the count is derived, never stored, so deleting a
  // request frees its slot.
  it('is virtual and read-only', () => {
    expect({
      virtual: field && 'virtual' in field && field.virtual,
      readOnly: (field?.admin as { readOnly?: boolean } | undefined)?.readOnly,
    }).toEqual({ virtual: true, readOnly: true });
  });

  it('counts the audit requests that hold the code, past the access rules', async () => {
    await read({ code: 'EAKWTMC', ladder: TIERED });

    expect(count).toHaveBeenCalledWith({
      collection: 'audit-requests',
      where: { 'promo.code': { equals: 'EAKWTMC' } },
      overrideAccess: true,
    });
  });

  // An invoice takes a code too: when the owner sends it with one, or when the client enters one.
  it('counts the invoices that hold the code and were not cancelled, past the access rules', async () => {
    await read({ code: 'EAKWTMC', ladder: TIERED });

    expect(count).toHaveBeenCalledWith({
      collection: 'invoices',
      where: { and: [{ 'promo.code': { equals: 'EAKWTMC' } }, { status: { not_equals: 'cancelled' } }] },
      overrideAccess: true,
    });
  });

  it('says how many redemptions, the step, and the percent the next one gets', async () => {
    expect(await read({ code: 'EAKWTMC', ladder: TIERED })).toBe('4 redemptions, step 2 of 3: 20% off next');
  });

  it('leaves the step out of a flat code', async () => {
    expect(await read({ code: 'FFKWTMC', ladder: [{ redemptions: 1, percent: 50 }] })).toBe(
      '4 redemptions: 50% off next'
    );
  });

  it('counts one redemption in the singular', async () => {
    holding(0, 1);

    expect(await read({ code: 'FFKWTMC', ladder: [{ redemptions: 1, percent: 50 }] })).toBe(
      '1 redemption: 50% off next'
    );
  });

  it('is empty for a code still being written', async () => {
    expect(await read({ ladder: [] })).toBe('');
  });

  it('is empty when there is no data at all', async () => {
    expect(await read(undefined)).toBe('');
  });

  // The site's own reads count on their own; a second count per read would be waste.
  it('skips the count for a read that asks it to', async () => {
    context.skipStanding = true;

    expect({ standing: await read({ code: 'EAKWTMC', ladder: TIERED }), counted: count.mock.calls.length }).toEqual({
      standing: '',
      counted: 0,
    });
  });

  it('is skipped under the name the repository sets', () => {
    expect(SKIP_STANDING).toBe('skipStanding');
  });

  it('defines a redemption as an audit request holding the code', () => {
    expect(redemptionsOf('EAKWTMC')).toEqual({ 'promo.code': { equals: 'EAKWTMC' } });
  });

  // Cancelling an invoice frees its slot. A draft never holds a code: it is taken when the invoice is sent.
  it('defines a redemption as an invoice holding the code, unless it was cancelled', () => {
    expect(invoiceRedemptionsOf('EAKWTMC')).toEqual({
      and: [{ 'promo.code': { equals: 'EAKWTMC' } }, { status: { not_equals: 'cancelled' } }],
    });
  });
});

describe('PromoCodes offered sweep', () => {
  const update = vi.fn();
  const run = (doc: object, context: object = {}): ReturnType<CollectionAfterChangeHook> => {
    const hook = PromoCodes.hooks?.afterChange?.[0];

    if (!hook) {
      throw new Error('PromoCodes has no afterChange hook');
    }

    return hook({ doc, context, req: { payload: { update } } } as unknown as Parameters<typeof hook>[0]);
  };

  beforeEach(() => {
    update.mockResolvedValue({ docs: [] });
  });

  // Decision: the site offers one code. Flagging a second one unflags the
  // first, so the owner switches codes in one edit and never has two.
  it('unflags every other offered code when one is flagged', async () => {
    await run({ id: 'p1', offered: true });

    expect(update).toHaveBeenCalledWith({
      collection: 'promo-codes',
      where: { and: [{ offered: { equals: true } }, { id: { not_equals: 'p1' } }] },
      data: { offered: false },
      overrideAccess: true,
      context: { offeredSweep: true },
    });
  });

  it('does nothing for a code that is not offered', async () => {
    await run({ id: 'p1', offered: false });

    expect(update).not.toHaveBeenCalled();
  });

  it('does not sweep from inside a sweep', async () => {
    await run({ id: 'p2', offered: true }, { offeredSweep: true });

    expect(update).not.toHaveBeenCalled();
  });

  it('returns the document', async () => {
    expect(await run({ id: 'p1', offered: true })).toEqual({ id: 'p1', offered: true });
  });
});
