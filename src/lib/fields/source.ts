/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { NamedGroupField, TextField } from 'payload';

const UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

/** A named group whose fields are all text, so a reader need not narrow them. */
type SourceField = Omit<NamedGroupField, 'fields'> & { fields: TextField[] };

/**
 * Where a lead came from: the UTM parameters of the landing URL and the
 * referrer. The form's action fills it in when the lead is stored, so every
 * field is read-only in the admin.
 */
export const sourceField = (): SourceField => ({
  name: 'source',
  type: 'group',
  admin: { description: 'Where the request came from.' },
  fields: [
    ...UTM_FIELDS.map((name): TextField => ({ name, type: 'text', admin: { readOnly: true } })),
    { name: 'referrer', type: 'text', admin: { readOnly: true } },
  ],
});
