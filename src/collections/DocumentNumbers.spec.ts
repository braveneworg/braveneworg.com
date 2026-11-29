/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Access, NumberField, SelectField } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

import { DocumentNumbers } from './DocumentNumbers';

type AccessArgs = Parameters<Access>[0];

const admin = { req: { user: { id: '1' } } } as AccessArgs;

describe('DocumentNumbers collection', () => {
  it('has the slug the number fields count by', () => {
    expect(DocumentNumbers.slug).toBe('document-numbers');
  });

  // A number is never changed and never used again, so nobody creates, edits or deletes a run by hand: the save
  // of a new document moves it, below the access rules.
  it('is read by an admin and written by nobody', () => {
    const { read, create, update, delete: remove } = DocumentNumbers.access ?? {};

    expect({ read, written: [create, update, remove].map((access) => access?.(admin)) }).toEqual({
      read: authenticated,
      written: [false, false, false],
    });
  });

  it('is kept out of the admin’s navigation', () => {
    expect(DocumentNumbers.admin?.hidden).toBe(true);
  });

  // One document a run. The unique index is what keeps two saves, racing to start a run, from starting two.
  it('holds one count for each run of numbers', () => {
    const [run, count] = DocumentNumbers.fields as [SelectField, NumberField];

    expect({
      run: [run.name, run.type, run.unique, run.required, run.options],
      count: [count.name, count.type, count.required],
    }).toEqual({
      run: ['run', 'select', true, true, ['invoice', 'estimate']],
      count: ['count', 'number', true],
    });
  });
});
