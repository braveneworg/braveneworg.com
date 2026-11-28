/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { globSync, readFileSync } from 'node:fs';
import * as path from 'node:path';

/**
 * The owner's decision (2026-11-11): the business is written "Brave New Org,
 * LLC" everywhere it is named, and the header's logo and brand stay "Brave New
 * Org". The name is spelled out in pages, metadata, feeds, emails and the
 * seed, so nothing but a scan of the source says whether a new mention kept
 * the rule.
 *
 * The rule is for what is written here. What the owner writes in the admin
 * is theirs: the seed mirrors it word for word and adds no ", LLC" to it
 * (the owner, 2026-11-22). `OWNER_WORDING` lists those sentences.
 */
const REPO_ROOT = path.join(import.meta.dirname, '..');

/** The header brand, and the specs that find the header by it. */
const HEADER_BRAND = [
  'src/components/layout/brand-link.tsx',
  'src/components/layout/brand-link.spec.tsx',
  'src/components/layout/site-header.spec.tsx',
];

/**
 * The sender name in `EMAIL_FROM`. Resend documents `Name <address>` and
 * nothing about a comma or quotes in the name, and a rejected sender stops
 * every audit and contact email. The sender stays the name alone until a real
 * send has proved the longer form; the emails are signed with the legal name.
 */
const SENDER_NAME = ['src/lib/services/EmailService.spec.ts'];

const EXEMPT = new Set([...HEADER_BRAND, ...SENDER_NAME]);

/** Where the owner's wording is mirrored, and the specs that hold it there. */
const SEED = 'src/seed/';

/**
 * The owner's own sentences on the live site that name the business without
 * ", LLC": the About page's heading, a sentence in the excerpt of each of
 * three articles, and the opening of Wake Forest's copy. Each is let
 * through in the seed, as far as it is quoted here and no further, and
 * nowhere else. A new one is added only when the live site has it.
 */
const OWNER_WORDING = [
  'About Brave New Org',
  'At Brave New Org we build',
  'At Brave New Org, we treat maintenance',
  'At Brave New Org, search visibility',
  'Brave New Org is based in Wake Forest',
];

/** The name with anything but ", LLC" after it. */
const BARE_NAME = /Brave New Org(?!, LLC)/;

/** A line of the seed without the owner's sentences; any other line as it is. */
const withoutOwnerWording = (file: string, line: string): string =>
  file.startsWith(SEED) ? OWNER_WORDING.reduce((rest, wording) => rest.replaceAll(wording, ''), line) : line;

const scanned = globSync('src/**/*.{ts,tsx,css}', { cwd: REPO_ROOT })
  .map((file) => file.split(path.sep).join('/'))
  .filter((file) => !EXEMPT.has(file));

const bareMentions = (file: string): string[] =>
  readFileSync(path.join(REPO_ROOT, file), 'utf8')
    .split('\n')
    .flatMap((line, index) => (BARE_NAME.test(withoutOwnerWording(file, line)) ? [`${file}:${index + 1}`] : []));

/** The seed's data, without its specs: what a re-seed writes. */
const seedData = globSync(`${SEED}*.ts`, { cwd: REPO_ROOT })
  .filter((file) => !file.endsWith('.spec.ts'))
  .map((file) => readFileSync(path.join(REPO_ROOT, file), 'utf8'))
  .join('\n');

describe('the legal name', () => {
  it('follows every mention of the business outside the header brand', () => {
    expect(scanned.flatMap(bareMentions)).toEqual([]);
  });

  // A sentence the seed no longer holds, or holds with ", LLC" after it, is an exception to nothing.
  it("is let through only in the owner's sentences the seed still holds", () => {
    expect(OWNER_WORDING.filter((wording) => !seedData.replaceAll(`${wording}, LLC`, '').includes(wording))).toEqual(
      []
    );
  });

  it('is not in the header brand', () => {
    expect(readFileSync(path.join(REPO_ROOT, 'src/components/layout/brand-link.tsx'), 'utf8')).not.toContain('LLC');
  });

  // An empty scan would pass the first test whatever the source says.
  it('scans the source', () => {
    expect(scanned).toContain('src/lib/seo/metadata.ts');
  });
});
