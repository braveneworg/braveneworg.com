/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field, FieldHook, GroupField, SelectField, TextField } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

import { QuoteRequests } from './QuoteRequests';

const fieldNamed = (name: string): Field | undefined =>
  QuoteRequests.fields.find((field) => 'name' in field && field.name === name);

/** The hook that writes the full name, called as Payload calls it before a save. */
const writeFullName = (args: { siblingData: object; originalDoc?: object }): unknown => {
  const [hook] = (fieldNamed('fullName') as TextField).hooks?.beforeChange ?? [];

  return (hook as FieldHook)(args as Parameters<FieldHook>[0]);
};

describe('QuoteRequests collection', () => {
  it('has the expected slug and the owner’s names for it', () => {
    expect({ slug: QuoteRequests.slug, labels: QuoteRequests.labels }).toEqual({
      slug: 'quote-requests',
      labels: { singular: 'Quote request', plural: 'Quote requests' },
    });
  });

  // The quote form never writes through the REST API. The server action uses
  // the Local API with `overrideAccess: true`, so every operation stays closed
  // to anyone without an admin session.
  it('is admin-only for every operation', () => {
    expect(QuoteRequests.access).toEqual({
      read: authenticated,
      create: authenticated,
      update: authenticated,
      delete: authenticated,
    });
  });

  it('stores the fields the form collects, the phone and the website optional', () => {
    expect(
      ['firstName', 'lastName', 'email', 'phone', 'website', 'message'].map((name) => {
        const field = fieldNamed(name);

        return [name, field?.type, Boolean(field && 'required' in field && field.required)];
      })
    ).toEqual([
      ['firstName', 'text', true],
      ['lastName', 'text', true],
      ['email', 'email', true],
      ['phone', 'text', false],
      ['website', 'text', false],
      ['message', 'textarea', true],
    ]);
  });

  it('records where the lead came from, as an audit request does', () => {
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

  // Decision: nothing on the site reads the status; it is the owner's own record of where a request stands.
  it('starts every request as new, and lets the owner move it on', () => {
    const status = fieldNamed('status') as SelectField;

    expect({ defaultValue: status.defaultValue, required: status.required, options: status.options }).toEqual({
      defaultValue: 'new',
      required: true,
      options: [
        { label: 'New', value: 'new' },
        { label: 'Contacted', value: 'contacted' },
        { label: 'Quoted', value: 'quoted' },
        { label: 'Won', value: 'won' },
        { label: 'Lost', value: 'lost' },
        { label: 'Declined', value: 'declined' },
      ],
    });
  });

  it('has an internal note for the owner', () => {
    expect(fieldNamed('internalNote')?.type).toBe('textarea');
  });

  it('lists the newest request first', () => {
    expect(QuoteRequests.defaultSort).toBe('-createdAt');
  });
});

// Decision: the admin titles a request by the full name. Payload takes a
// title from one stored field, never a virtual one, so the full name is
// stored beside the two it is made of.
describe('QuoteRequests full name', () => {
  it('titles a request by it, and leads the list with it', () => {
    expect({ title: QuoteRequests.admin?.useAsTitle, columns: QuoteRequests.admin?.defaultColumns }).toEqual({
      title: 'fullName',
      columns: ['fullName', 'email', 'status', 'createdAt'],
    });
  });

  it('is a stored text field the owner reads and never types', () => {
    const { type, virtual, admin } = fieldNamed('fullName') as TextField;

    expect({ type, virtual, readOnly: admin?.readOnly }).toEqual({ type: 'text', virtual: undefined, readOnly: true });
  });

  it('is written from the first and last name on every save', () => {
    expect(writeFullName({ siblingData: { firstName: 'Pat', lastName: 'Owner' } })).toBe('Pat Owner');
  });

  // A save that carries only a status must not blank the title.
  it('keeps the stored names when a save leaves them out', () => {
    expect(
      writeFullName({ siblingData: { status: 'quoted' }, originalDoc: { firstName: 'Pat', lastName: 'Owner' } })
    ).toBe('Pat Owner');
  });

  it('follows a name the owner corrects', () => {
    expect(
      writeFullName({ siblingData: { lastName: 'Owens' }, originalDoc: { firstName: 'Pat', lastName: 'Owner' } })
    ).toBe('Pat Owens');
  });
});
