/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Literal paths: the security lint flags a file read whose path is built from a variable.
const layoutSource = (): string => readFileSync(join(import.meta.dirname, '(payload)', 'layout.tsx'), 'utf-8');
const pageSource = (): string =>
  readFileSync(join(import.meta.dirname, '(payload)', 'admin', '[[...segments]]', 'page.tsx'), 'utf-8');
const notFoundSource = (): string =>
  readFileSync(join(import.meta.dirname, '(payload)', 'admin', '[[...segments]]', 'not-found.tsx'), 'utf-8');

const RENDERS_AT_REQUEST_TIME = /import \{ connection \} from 'next\/server'[\s\S]*await connection\(\)/;

/**
 * The admin reads cookies, the database and the clock on every request, so it
 * can never be prerendered. Cache Components' blocking-route check looks only
 * for an `instant = false` in the route's tree, and its dev prerender runs
 * every server component until one reaches a dynamic API, so without these
 * lines the admin raises "Blocking Route" and "the unstable value Date.now()"
 * in the dev overlay. Both files are Payload's scaffold; this spec keeps the
 * lines if they are ever regenerated.
 */
describe('the Payload admin scaffold', () => {
  it('lets the admin block, as the frontend layout does', () => {
    expect(layoutSource()).toContain('export const instant = false');
  });

  it('renders the layout only at request time', () => {
    expect(layoutSource()).toMatch(RENDERS_AT_REQUEST_TIME);
  });

  // React renders the page's server component alongside the layout, so the
  // layout's wait alone does not keep the prerender out of the page.
  it('renders the page only at request time', () => {
    expect(pageSource()).toMatch(RENDERS_AT_REQUEST_TIME);
  });

  // The prerender renders the segment's not-found boundary as well, and
  // Payload's not-found view reads the clock too.
  it('renders the not-found view only at request time', () => {
    expect(notFoundSource()).toMatch(RENDERS_AT_REQUEST_TIME);
  });
});
