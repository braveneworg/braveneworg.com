/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field, NumberField, TextareaField, TextField } from 'payload';

import { SKIP_STANDING } from '@/collections/PromoCodes';
import { authenticated } from '@/lib/access/authenticated';
import { SLOT_HELD, validateAuditLimit } from '@/lib/audit-capacity';

import { AuditCapacity } from './AuditCapacity';

const fieldNamed = (name: string): Field | undefined =>
  AuditCapacity.fields.find((field) => 'name' in field && field.name === name);

describe('audit-capacity global', () => {
  it('has the expected slug and the owner’s name for it', () => {
    expect({ slug: AuditCapacity.slug, label: AuditCapacity.label }).toEqual({
      slug: 'audit-capacity',
      label: 'Audit capacity',
    });
  });

  // Unlike the other globals this one is not public: how many audits are in
  // hand is the owner's business. The site reads it past the access rules.
  it('is closed to everyone without an admin session, to read and to change', () => {
    expect(AuditCapacity.access).toEqual({ read: authenticated, update: authenticated });
  });

  it('expires the site’s cached standing after a change', () => {
    expect(AuditCapacity.hooks?.afterChange?.length).toBe(1);
  });

  it('holds the limit, where audits stand, and the wording a visitor reads while full', () => {
    expect(AuditCapacity.fields.map((field) => ('name' in field ? field.name : ''))).toEqual([
      'limit',
      'standing',
      'heading',
      'message',
    ]);
  });

  // Decision: five to start, and zero is how the owner closes audits, so the
  // limit has its own validator: a price setting refuses zero.
  it('takes the limit as a whole number that starts at five and may be zero', () => {
    const limit = fieldNamed('limit') as NumberField;

    expect({
      type: limit.type,
      required: limit.required,
      defaultValue: limit.defaultValue,
      validate: limit.validate,
      min: limit.min,
    }).toEqual({ type: 'number', required: true, defaultValue: 5, validate: validateAuditLimit, min: 0 });
  });

  it('starts the heading and the message at the default wording, both required', () => {
    const heading = fieldNamed('heading') as TextField;
    const message = fieldNamed('message') as TextareaField;

    expect({
      heading: [heading.type, heading.required, heading.defaultValue],
      message: [message.type, message.required, message.defaultValue],
    }).toEqual({
      heading: ['text', true, 'Audits are full right now'],
      message: ['textarea', true, 'Every audit slot is taken. Leave your email and we’ll get in touch when one opens.'],
    });
  });
});

describe('audit-capacity standing', () => {
  const field = fieldNamed('standing');
  const count = vi.fn();
  const context: { skipStanding?: boolean } = {};
  const read = async (data: object | undefined): Promise<unknown> => {
    const hook = field && 'hooks' in field ? field.hooks?.afterRead?.[0] : undefined;

    if (!hook) {
      throw new Error('standing has no afterRead hook');
    }

    return hook({ data, req: { payload: { count } }, context } as unknown as Parameters<typeof hook>[0]);
  };

  beforeEach(() => {
    count.mockResolvedValue({ totalDocs: 3 });
    context.skipStanding = false;
  });

  // Derived on every read, never stored: the line is always the live count.
  it('is virtual and read-only', () => {
    expect({
      virtual: field && 'virtual' in field && field.virtual,
      readOnly: (field?.admin as { readOnly?: boolean } | undefined)?.readOnly,
    }).toEqual({ virtual: true, readOnly: true });
  });

  it('counts the audit requests that hold a slot, past the access rules', async () => {
    await read({ limit: 5 });

    expect(count).toHaveBeenCalledWith({ collection: 'audit-requests', where: SLOT_HELD, overrideAccess: true });
  });

  it('tells the owner how many slots are taken against the limit', async () => {
    expect(await read({ limit: 5 })).toBe('3 of 5 slots taken. Audits are open.');
  });

  it('says audits are full when the limit is reached', async () => {
    expect(await read({ limit: 3 })).toBe('3 of 3 slots taken. Audits are full.');
  });

  // Before the first save the global has no stored limit; the screen shows the default's.
  it('reads a missing limit as the default', async () => {
    expect(await read(undefined)).toBe('3 of 5 slots taken. Audits are open.');
  });

  // The site's own read counts once, in the repository.
  it('skips the count for a read that asks it to, under the name the repositories set', async () => {
    Reflect.set(context, SKIP_STANDING, true);

    expect({ standing: await read({ limit: 5 }), counted: count.mock.calls.length }).toEqual({
      standing: '',
      counted: 0,
    });
  });
});
