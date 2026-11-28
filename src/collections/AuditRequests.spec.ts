/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field, GroupField, SelectField } from 'payload';

import { authenticated } from '@/lib/access/authenticated';
import { revalidateAuditCapacityAfterChange, revalidateAuditCapacityAfterDelete } from '@/lib/hooks/revalidate';

import { AuditRequests } from './AuditRequests';

const fieldNamed = (name: string): Field | undefined =>
  AuditRequests.fields.find((field) => 'name' in field && field.name === name);

describe('AuditRequests collection', () => {
  // The public form never writes through the REST API. The server action uses
  // the Local API with `overrideAccess: true`, so every operation here can stay
  // closed to anyone without an admin session.
  it('is admin-only for every operation', () => {
    expect(AuditRequests.access).toEqual({
      read: authenticated,
      create: authenticated,
      update: authenticated,
      delete: authenticated,
    });
  });

  it('stores the fields the form collects', () => {
    expect(
      ['businessName', 'websiteUrl', 'contactName', 'email', 'phone', 'message'].map((name) => fieldNamed(name)?.type)
    ).toEqual(['text', 'text', 'text', 'email', 'text', 'textarea']);
  });

  it('records where the lead came from', () => {
    const source = fieldNamed('source') as GroupField;

    expect(source.fields.map((field) => ('name' in field ? field.name : ''))).toEqual([
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'referrer',
    ]);
  });

  it('starts every request as new', () => {
    const status = fieldNamed('status') as SelectField;

    expect({ defaultValue: status.defaultValue, first: status.options[0] }).toEqual({
      defaultValue: 'new',
      first: { label: 'New', value: 'new' },
    });
  });

  it('has an internal note for the owner', () => {
    expect(fieldNamed('internalNote')?.type).toBe('textarea');
  });
});

describe('AuditRequests payment', () => {
  const payment = fieldNamed('payment') as GroupField;
  const subfield = (name: string): Field | undefined =>
    payment.fields.find((field) => 'name' in field && field.name === name);
  /** The admin options every data field shares; `admin` is a union across field types. */
  const adminOf = (name: string): { hidden?: boolean; readOnly?: boolean } | undefined =>
    subfield(name)?.admin as { hidden?: boolean; readOnly?: boolean } | undefined;

  // Decision: payment is a fact apart from the owner's pipeline, written only
  // by the Stripe webhook, so the pipeline still works for an unpaid request.
  it('keeps the payment apart from the status, in a group', () => {
    expect(
      ['payToken', 'checkoutSessionId', 'paymentIntentId', 'customerId', 'amount', 'paidAt'].map(
        (name) => subfield(name)?.type
      )
    ).toEqual(['text', 'text', 'text', 'text', 'number', 'date']);
  });

  it('indexes the pay token and the session id, the two lookups the site makes', () => {
    expect(
      [subfield('payToken'), subfield('checkoutSessionId')].map((field) => field && 'index' in field && field.index)
    ).toEqual([true, true]);
  });

  it('hides the pay token from the admin, since it is the key to the pay page', () => {
    expect(adminOf('payToken')?.hidden).toBe(true);
  });

  it('shows the rest of the group read-only, so the owner never edits what Stripe wrote', () => {
    expect(
      ['checkoutSessionId', 'paymentIntentId', 'customerId', 'amount', 'paidAt'].map((name) => adminOf(name)?.readOnly)
    ).toEqual([true, true, true, true, true]);
  });

  it('leaves the status pipeline as it was', () => {
    const status = fieldNamed('status') as SelectField;

    expect(status.options.map((option) => (typeof option === 'string' ? option : option.value))).toEqual([
      'new',
      'contacted',
      'audit-sent',
      'won',
      'lost',
    ]);
  });
});

describe('AuditRequests paymentState', () => {
  const field = fieldNamed('paymentState');
  const read = async (data: object): Promise<unknown> => {
    const hook = field && 'hooks' in field ? field.hooks?.afterRead?.[0] : undefined;

    if (!hook) {
      throw new Error('paymentState has no afterRead hook');
    }

    return hook({ data } as Parameters<typeof hook>[0]);
  };

  // The list view cannot show a group's subfield as a column, so a virtual
  // field beside the group says Paid or Unpaid for the owner at a glance.
  it('is virtual, so nothing is stored twice', () => {
    expect(field && 'virtual' in field && field.virtual).toBe(true);
  });

  it('reads Paid from a paid-at date', async () => {
    expect(await read({ payment: { paidAt: '2026-11-08T12:00:00.000Z' } })).toBe('Paid');
  });

  it('reads Unpaid without one', async () => {
    expect(await read({ payment: {} })).toBe('Unpaid');
  });

  it('is a default column of the list', () => {
    expect(AuditRequests.admin?.defaultColumns).toContain('paymentState');
  });
});

describe('AuditRequests promo', () => {
  const promo = fieldNamed('promo') as GroupField;
  const subfield = (name: string): Field | undefined =>
    promo.fields.find((field) => 'name' in field && field.name === name);

  // Decision: a code is redeemed when the request is stored, and the discount
  // is fixed then, so the thank-you, the pay page and Checkout all charge the
  // same number. The group is what the counts and the Checkout read.
  it('fixes the code, the percent and the discounted amount on the request', () => {
    expect(['code', 'percent', 'amount'].map((name) => subfield(name)?.type)).toEqual(['text', 'number', 'number']);
  });

  it('indexes the code, which every redemption count looks up', () => {
    const code = subfield('code');

    expect(code && 'index' in code && code.index).toBe(true);
  });

  it('is read-only in the admin, since the discount was fixed at submission', () => {
    expect(
      ['code', 'percent', 'amount'].map((name) => (subfield(name)?.admin as { readOnly?: boolean })?.readOnly)
    ).toEqual([true, true, true]);
  });
});

describe('AuditRequests audit capacity', () => {
  // A payment, a status change and a deletion each move the count of audit
  // slots held, so each expires the standing the pages read from the cache.
  it('expires the cached standing after a change and after a deletion', () => {
    expect(AuditRequests.hooks).toEqual({
      afterChange: [revalidateAuditCapacityAfterChange],
      afterDelete: [revalidateAuditCapacityAfterDelete],
    });
  });
});
