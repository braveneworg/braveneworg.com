/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { LinkFeatureServerProps } from '@payloadcms/richtext-lexical';
import type { NamedGroupField, TextFieldSingleValidation } from 'payload';

// Site paths, secure URLs, phone and email links, and in-page anchors. Plain
// `http:` and script URLs are refused.
const ALLOWED_HREF = /^(\/|https:\/\/|tel:|mailto:|#)/;

export const validateHref: TextFieldSingleValidation = (value, { required }) => {
  if (typeof value !== 'string' || value.length === 0) {
    return required ? 'This link needs an address.' : true;
  }

  return ALLOWED_HREF.test(value) ? true : 'Start the link with /, https://, tel: or mailto:';
};

/** An outside site's address: empty, or a full `https://` URL. */
export const validateWebsite: TextFieldSingleValidation = (value) => {
  if (typeof value !== 'string' || value.length === 0) {
    return true;
  }

  return value.startsWith('https://') && URL.canParse(value) ? true : 'Enter the full address, starting with https://';
};

interface LinkFieldOptions {
  name?: string;
  required?: boolean;
}

/** A label and an address, used by every CTA and nav item. */
export const linkField = ({ name = 'link', required = true }: LinkFieldOptions = {}): NamedGroupField => ({
  name,
  type: 'group',
  fields: [
    { name: 'label', type: 'text', required },
    { name: 'href', type: 'text', required, validate: validateHref },
  ],
});

type LinkDrawerFields = Extract<NonNullable<LinkFeatureServerProps['fields']>, (...args: never[]) => unknown>;

/** The box the rich text link drawer shows as "Open in new tab". */
const NEW_TAB_FIELD = 'newTab';

/**
 * The fields of the rich text editor's link drawer, without "Open in new
 * tab". Where a link opens is read from its address (`isOutsideLink`): an
 * outside link always opens a new tab and a link to this site never does, so
 * the box would be a choice that changes nothing. What it stored on links
 * written before stays in the database, unread.
 */
export const richTextLinkFields: LinkDrawerFields = ({ defaultFields }) =>
  defaultFields.filter(({ name }) => name !== NEW_TAB_FIELD);
