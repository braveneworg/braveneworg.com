/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field, SelectField } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

import { WaitlistEntries } from './WaitlistEntries';

const fieldNamed = (name: string): Field | undefined =>
  WaitlistEntries.fields.find((field) => 'name' in field && field.name === name);

describe('WaitlistEntries collection', () => {
  it('has the expected slug and the owner’s names for it', () => {
    expect({ slug: WaitlistEntries.slug, labels: WaitlistEntries.labels }).toEqual({
      slug: 'waitlist-entries',
      labels: { singular: 'Waitlist entry', plural: 'Waitlist entries' },
    });
  });

  // The waitlist form never writes through the REST API. The server action
  // uses the Local API with `overrideAccess: true`, so every operation stays
  // closed to anyone without an admin session.
  it('is admin-only for every operation', () => {
    expect(WaitlistEntries.access).toEqual({
      read: authenticated,
      create: authenticated,
      update: authenticated,
      delete: authenticated,
    });
  });

  // Decision: an email address, and a phone number if given. Nothing else is asked.
  it('holds an email, an optional phone and a status, and nothing else', () => {
    expect(
      WaitlistEntries.fields.map((field) => [
        'name' in field && field.name,
        field.type,
        'required' in field && Boolean(field.required),
      ])
    ).toEqual([
      ['email', 'email', true],
      ['phone', 'text', false],
      ['status', 'select', true],
    ]);
  });

  it('indexes the email, which every new entry is looked up by', () => {
    const email = fieldNamed('email');

    expect(email && 'index' in email && email.index).toBe(true);
  });

  // Decision: reopening is by hand. An entry is Waiting until the owner has contacted the person.
  it('starts every entry as waiting, and lets the owner mark it contacted', () => {
    const status = fieldNamed('status') as SelectField;

    expect({ defaultValue: status.defaultValue, options: status.options }).toEqual({
      defaultValue: 'waiting',
      options: [
        { label: 'Waiting', value: 'waiting' },
        { label: 'Contacted', value: 'contacted' },
      ],
    });
  });

  // The owner works through the list in the order people asked.
  it('lists the oldest entry first, titled by its email', () => {
    expect({
      sort: WaitlistEntries.defaultSort,
      title: WaitlistEntries.admin?.useAsTitle,
      columns: WaitlistEntries.admin?.defaultColumns,
    }).toEqual({ sort: 'createdAt', title: 'email', columns: ['email', 'phone', 'status', 'createdAt'] });
  });
});
