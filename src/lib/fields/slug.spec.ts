/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { FieldHook, FieldHookArgs } from 'payload';

import { formatSlug, slugField } from './slug';

const beforeValidate = (): FieldHook => {
  const hook = slugField().hooks?.beforeValidate?.[0];

  if (hook === undefined) {
    throw new Error('slugField() has no beforeValidate hook');
  }

  return hook;
};

const runHook = (args: { value?: unknown; data?: Record<string, unknown> }): unknown =>
  beforeValidate()(args as unknown as FieldHookArgs);

describe('formatSlug', () => {
  it('lower-cases and hyphenates words', () => {
    expect(formatSlug('Wake Forest')).toBe('wake-forest');
  });

  it('drops punctuation and collapses repeated separators', () => {
    expect(formatSlug('  Wix vs. a custom site -- for a contractor!  ')).toBe('wix-vs-a-custom-site-for-a-contractor');
  });

  it('strips accents rather than dropping the letter', () => {
    expect(formatSlug('Café Résumé')).toBe('cafe-resume');
  });
});

describe('slugField', () => {
  it('is a required, unique text field named slug', () => {
    expect(slugField()).toMatchObject({ name: 'slug', type: 'text', required: true, unique: true, index: true });
  });

  it('formats a slug the editor typed', () => {
    expect(runHook({ value: 'Chapel Hill', data: { title: 'Ignored' } })).toBe('chapel-hill');
  });

  it('falls back to the title when the slug is empty', () => {
    expect(runHook({ value: '', data: { title: 'Launch Site' } })).toBe('launch-site');
  });

  it('falls back to the named source field', () => {
    const hook = slugField('name').hooks?.beforeValidate?.[0];

    expect(hook?.({ value: undefined, data: { name: 'Apex' } } as unknown as FieldHookArgs)).toBe('apex');
  });

  it('leaves the value alone when the hook gets no document data', () => {
    expect(runHook({ value: '' })).toBe('');
  });

  it('leaves the value alone when there is nothing to build it from', () => {
    expect(runHook({ value: undefined, data: {} })).toBeUndefined();
  });
});
