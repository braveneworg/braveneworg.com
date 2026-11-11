import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A literal path: the security lint flags a file read whose path is built from a variable.
const stylesheet = (): string => readFileSync(join(import.meta.dirname, 'globals.css'), 'utf-8');

/** The body of one `@utility` rule, up to the next rule or layer at the top level. */
const utility = (name: string): string => stylesheet().split(`@utility ${name} {`)[1]?.split(/\n@/)[0] ?? '';

/**
 * A band whose height comes from its text is a fraction of a pixel tall
 * (237.797px on /work at 1280). A wedge that ends exactly on the band's
 * bottom edge then covers only part of the last pixel row, and the navy
 * under it shows as a grey hairline across the page. No unit test can see a
 * pixel, so this pins the rule that closes the seam.
 */
describe('the angled edge', () => {
  it('ends a pixel below the band, so no navy shows under it', () => {
    expect(utility('band-wedge')).toMatch(/&::after \{[^}]*\bbottom: -1px;/);
  });
});
