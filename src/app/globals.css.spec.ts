/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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

/**
 * A hero's phone hangs past its band's edge, over the top right corner of
 * the block below. That block reads the hang from the band it follows, and
 * the sizes are the hero's: a 340px column and a 48px gap, the frame 128px
 * past the edge, and 56px more with the case study link under it.
 */
describe('the hang', () => {
  it('tells the block after a hanging phone how wide the phone’s column is and how far it hangs', () => {
    expect(utility('beside-hang')).toMatch(
      /\[data-hang\] \+ & \{[^}]*--hang-column: 24\.25rem;[^}]*--hang-depth: 8rem;/
    );
  });

  it('hangs 56px further with the case study link under the frame', () => {
    expect(utility('beside-hang')).toMatch(/\[data-hang='captioned'\] \+ & \{[^}]*--hang-depth: 11\.5rem;/);
  });

  // Below md the phone is hidden, or sits under the text, and nothing stands beside it.
  it('is read from md up only, where the phone stands beside the text', () => {
    expect(utility('beside-hang')).toMatch(/^\s*@media \(width >= 48rem\) \{/);
  });

  it('gives the block after a hang its own variant', () => {
    expect(stylesheet()).toContain('@custom-variant after-hang ([data-hang] + &);');
  });
});
