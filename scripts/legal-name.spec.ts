import { globSync, readFileSync } from 'node:fs';
import * as path from 'node:path';

/**
 * The owner's decision (2026-11-11): the business is written "Brave New Org,
 * LLC" everywhere it is named, and the header's logo and brand stay "Brave New
 * Org". The name is spelled out in pages, metadata, feeds, emails and the
 * seed, so nothing but a scan of the source says whether a new mention kept
 * the rule.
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

/** The name with anything but ", LLC" after it. */
const BARE_NAME = /Brave New Org(?!, LLC)/;

const scanned = globSync('src/**/*.{ts,tsx,css}', { cwd: REPO_ROOT })
  .map((file) => file.split(path.sep).join('/'))
  .filter((file) => !EXEMPT.has(file));

const bareMentions = (file: string): string[] =>
  readFileSync(path.join(REPO_ROOT, file), 'utf8')
    .split('\n')
    .flatMap((line, index) => (BARE_NAME.test(line) ? [`${file}:${index + 1}`] : []));

describe('the legal name', () => {
  it('follows every mention of the business outside the header brand', () => {
    expect(scanned.flatMap(bareMentions)).toEqual([]);
  });

  it('is not in the header brand', () => {
    expect(readFileSync(path.join(REPO_ROOT, 'src/components/layout/brand-link.tsx'), 'utf8')).not.toContain('LLC');
  });

  // An empty scan would pass the first test whatever the source says.
  it('scans the source', () => {
    expect(scanned).toContain('src/lib/seo/metadata.ts');
  });
});
