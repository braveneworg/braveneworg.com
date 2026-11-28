/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field, NamedGroupField, TextField, TextFieldSingleValidation } from 'payload';

import { linkField, richTextLinkFields, validateHref, validateWebsite } from './link';

type ValidateOptions = Parameters<TextFieldSingleValidation>[1];

const check = (value: string | null | undefined, required: boolean): ReturnType<TextFieldSingleValidation> =>
  validateHref(value, { required } as ValidateOptions);

const subField = (group: NamedGroupField, name: string): Field | undefined =>
  group.fields.find((field) => 'name' in field && field.name === name);

describe('validateHref', () => {
  it.each(['/services', 'https://ncpsweb.com', 'tel:+19195550100', 'mailto:hello@example.com', '#main'])(
    'accepts %s',
    (href) => {
      expect(check(href, true)).toBe(true);
    }
  );

  it.each(['javascript:alert(1)', 'http://insecure.example.com', 'services'])('rejects %s', (href) => {
    expect(check(href, true)).toBe('Start the link with /, https://, tel: or mailto:');
  });

  it('requires a value when the link is required', () => {
    expect(check('', true)).toBe('This link needs an address.');
  });

  it('allows an empty optional link', () => {
    expect(check(undefined, false)).toBe(true);
  });
});

describe('validateWebsite', () => {
  const checkWebsite = (value: string | null | undefined): ReturnType<TextFieldSingleValidation> =>
    validateWebsite(value, {} as ValidateOptions);

  it('accepts a full https address', () => {
    expect(checkWebsite('https://ncpsweb.com')).toBe(true);
  });

  it.each(['ncpsweb.com', 'http://ncpsweb.com', 'https://'])('rejects %s', (value) => {
    expect(checkWebsite(value)).toBe('Enter the full address, starting with https://');
  });

  it('allows the field to stay empty', () => {
    expect(checkWebsite(null)).toBe(true);
  });
});

describe('linkField', () => {
  it('is a group named link by default, with a label and an address', () => {
    const field = linkField();

    expect({
      name: field.name,
      label: subField(field, 'label'),
      href: subField(field, 'href'),
    }).toMatchObject({
      name: 'link',
      label: { type: 'text', required: true },
      href: { type: 'text', required: true, validate: validateHref },
    });
  });

  it('takes a name and can be optional', () => {
    const field = linkField({ name: 'secondaryCta', required: false });
    const label = subField(field, 'label') as TextField;

    expect({ name: field.name, required: label.required }).toEqual({ name: 'secondaryCta', required: false });
  });
});

// Owner decision (2026-11-21): an outside link always opens in a new tab and a link to this site never does, so
// the editor's "Open in new tab" box would be a choice that changes nothing.
describe('richTextLinkFields', () => {
  const defaultFields = [
    { name: 'text', type: 'text' },
    { name: 'linkType', type: 'radio', options: [] },
    { name: 'url', type: 'text' },
    { name: 'doc', type: 'relationship', relationTo: 'pages' },
    { name: 'newTab', type: 'checkbox' },
  ] as Parameters<typeof richTextLinkFields>[0]['defaultFields'];

  const names = (): (string | undefined)[] =>
    richTextLinkFields({ defaultFields, config: {} as never }).map((field) =>
      'name' in field ? field.name : undefined
    );

  it('takes "Open in new tab" out of the rich text link drawer', () => {
    expect(names()).not.toContain('newTab');
  });

  it('keeps every other field the drawer has, in order', () => {
    expect(names()).toEqual(['text', 'linkType', 'url', 'doc']);
  });
});
