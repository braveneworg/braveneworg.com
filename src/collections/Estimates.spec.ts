/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Access, Field, SelectField } from 'payload';

import { serviceOnly } from '@/lib/fields/invoicing';

import { Estimates } from './Estimates';

const fieldNamed = (name: string): Field | undefined =>
  Estimates.fields.find((field) => 'name' in field && field.name === name);

type AccessArgs = Parameters<Access>[0];

const admin = { req: { user: { id: '1' } } } as AccessArgs;
const visitor = { req: { user: null } } as AccessArgs;

describe('Estimates collection', () => {
  it('has the expected slug and the owner’s names for it', () => {
    expect({ slug: Estimates.slug, labels: Estimates.labels }).toEqual({
      slug: 'estimates',
      labels: { singular: 'Estimate', plural: 'Estimates' },
    });
  });

  it('is titled by its number and lists who it is for, its total and where it stands', () => {
    expect({ title: Estimates.admin?.useAsTitle, columns: Estimates.admin?.defaultColumns }).toEqual({
      title: 'number',
      columns: ['number', 'clientName', 'total', 'standing', 'dateSent'],
    });
  });

  it('lists the newest estimate first', () => {
    expect(Estimates.defaultSort).toBe('-createdAt');
  });

  it('is closed to everyone without an admin session', () => {
    const { read, create, update } = Estimates.access ?? {};

    expect([read, create, update].map((access) => [access?.(admin), access?.(visitor)])).toEqual([
      [true, false],
      [true, false],
      [true, false],
    ]);
  });

  it('lets an admin delete a draft and nothing else', () => {
    expect([Estimates.access?.delete?.(admin), Estimates.access?.delete?.(visitor)]).toEqual([
      { status: { equals: 'draft' } },
      false,
    ]);
  });

  it('leaves duplicating to the site’s own action', () => {
    expect(Estimates.disableDuplicate).toBe(true);
  });

  // Never payable: no date due, no promo code, no payment.
  it('holds what an invoice holds, less everything about paying', () => {
    expect(Estimates.fields.map((field) => ('name' in field ? field.name : ''))).toEqual([
      'actions',
      'number',
      'token',
      'clientName',
      'clientEmail',
      'lineItems',
      'status',
      'standing',
      'total',
      'dateSent',
      'from',
    ]);
  });

  it('starts as a draft, and has no paid state', () => {
    const { defaultValue, access, options } = fieldNamed('status') as SelectField;

    expect({ defaultValue, access, options }).toEqual({
      defaultValue: 'draft',
      access: serviceOnly,
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Sent', value: 'sent' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
    });
  });
});

describe('Estimates actions', () => {
  // A sent document is closed to the form, so the panel's buttons are how the owner sends, cancels and so on.
  it('opens the form with the actions panel, drawn by the site’s own component', () => {
    expect(fieldNamed('actions')).toMatchObject({
      type: 'ui',
      admin: { components: { Field: '@/components/admin/document-actions#DocumentActions' } },
    });
  });
});

describe('Estimates preview', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.example.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('opens the estimate’s own page', () => {
    const preview = Estimates.admin?.preview as (doc: Record<string, unknown>) => string | null;

    expect(preview({ token: 'b'.repeat(64) })).toBe(`https://www.example.com/estimate/${'b'.repeat(64)}`);
  });

  it('opens a path on the same site when no server URL is set', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', undefined);

    const preview = Estimates.admin?.preview as (doc: Record<string, unknown>) => string | null;

    expect(preview({ token: 'b'.repeat(64) })).toBe(`/estimate/${'b'.repeat(64)}`);
  });

  it('has nothing to open before the draft is first saved', () => {
    const preview = Estimates.admin?.preview as (doc: Record<string, unknown>) => string | null;

    expect(preview({})).toBeNull();
  });
});
