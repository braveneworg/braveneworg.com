/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { FieldHook, TextField } from 'payload';

const COMBINING_MARKS = /[̀-ͯ]/g;
const NOT_SLUG_CHARACTERS = /[^a-z0-9\s-]/g;
const SEPARATORS = /[\s-]+/g;
const EDGE_HYPHENS = /^-|-$/g;

/** `"Wix vs. a Custom Site"` → `"wix-vs-a-custom-site"`. */
export const formatSlug = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(NOT_SLUG_CHARACTERS, '')
    .trim()
    .replace(SEPARATORS, '-')
    .replace(EDGE_HYPHENS, '');

const formatSlugHook =
  (sourceField: string): FieldHook =>
  ({ value, data }) => {
    if (typeof value === 'string' && value.length > 0) {
      return formatSlug(value);
    }

    const source: unknown = data === undefined ? undefined : Reflect.get(data, sourceField);

    return typeof source === 'string' && source.length > 0 ? formatSlug(source) : value;
  };

/**
 * The URL segment of a document. An editor can type one; when they leave it
 * empty it is built from `sourceField` (the title, by default).
 */
export const slugField = (sourceField = 'title'): TextField => ({
  name: 'slug',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  admin: {
    position: 'sidebar',
    description: 'The address of this page. Filled in from the title when left empty.',
  },
  hooks: { beforeValidate: [formatSlugHook(sourceField)] },
});
