import type { Access, NumberField } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

import { DocumentNumbers } from './DocumentNumbers';

describe('document-numbers global', () => {
  it('has the slug the number fields read it by', () => {
    expect(DocumentNumbers.slug).toBe('document-numbers');
  });

  // A number is never changed and never used again, so nobody sets the counter by hand: the save of a new
  // document moves it, past the access rules.
  it('is read by an admin and changed by nobody', () => {
    const { read, update } = DocumentNumbers.access ?? {};

    expect({ read, update: (update as Access)({ req: { user: { id: '1' } } } as Parameters<Access>[0]) }).toEqual({
      read: authenticated,
      update: false,
    });
  });

  it('is kept out of the admin’s navigation', () => {
    expect(DocumentNumbers.admin?.hidden).toBe(true);
  });

  it('holds the next number of each run, both starting at 1001', () => {
    expect(
      (DocumentNumbers.fields as NumberField[]).map(({ name, type, defaultValue }) => [name, type, defaultValue])
    ).toEqual([
      ['nextInvoice', 'number', 1001],
      ['nextEstimate', 'number', 1001],
    ]);
  });
});
