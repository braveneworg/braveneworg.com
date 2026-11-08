import type { Field, GroupField, SelectField } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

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
