/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { JsonLdNode } from '@/lib/seo/json-ld';

const LESS_THAN = /</g;

interface JsonLdProps {
  data: JsonLdNode | JsonLdNode[];
  /** The request's CSP nonce. */
  nonce?: string;
}

/**
 * Structured data for search engines. `<` is written as `<`, which JSON
 * parses back to `<` but which can never close the script element, so CMS text
 * cannot inject markup.
 */
export const JsonLd = ({ data, nonce }: JsonLdProps) => (
  <script
    type="application/ld+json"
    nonce={nonce}
    dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(LESS_THAN, '\\u003c') }}
  />
);
