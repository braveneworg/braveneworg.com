/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { runInNewContext } from 'node:vm';

import { render } from '@testing-library/react';

import { HoldPaintForFonts, StartFontLoads } from './font-loads';

/** The two families as `next/font` names them: the font, then the fallback face it makes for it. */
const FAMILIES = ["'Manrope', 'Manrope Fallback'", "'IBM Plex Sans', 'IBM Plex Sans Fallback'"];

/** What each family's load asks the browser for: one face of the family, at any size. */
const LOADS = ["1em 'Manrope', 'Manrope Fallback'", "1em 'IBM Plex Sans', 'IBM Plex Sans Fallback'"];

interface Ran {
  /** Every font the script asked `document.fonts` to load, in order. */
  loads: string[];
  /** Every media query the script asked about. */
  queries: string[];
}

/**
 * What a script does in a browser: `wide` is the answer every media query gets. The script is run in a
 * context of its own that holds the two things it may touch and nothing else.
 */
const run = (script: Element | null, wide: boolean): Ran => {
  const ran: Ran = { loads: [], queries: [] };

  runInNewContext(script?.innerHTML ?? '', {
    document: { fonts: { load: (font: string): number => ran.loads.push(font) } },
    matchMedia: (query: string): { matches: boolean } => {
      ran.queries.push(query);

      return { matches: wide };
    },
  });

  return ran;
};

describe('HoldPaintForFonts', () => {
  // A font load begun before `<body>` opens holds Chromium's first paint for the font, for 100 ms at most.
  // From `md` up a late font moves the page (the header's row, a heading that wraps), so those screens wait.
  it('asks for each family on a screen from md up', () => {
    const { container } = render(<HoldPaintForFonts families={FAMILIES} />);

    expect(run(container.querySelector('script'), true).loads).toEqual(LOADS);
  });

  // On a phone the fallback faces put every line where the fonts will, so nothing waits for them.
  it('asks for none on a phone', () => {
    const { container } = render(<HoldPaintForFonts families={FAMILIES} />);

    expect(run(container.querySelector('script'), false).loads).toEqual([]);
  });

  it('draws the line at the md breakpoint', () => {
    const { container } = render(<HoldPaintForFonts families={FAMILIES} />);

    expect(run(container.querySelector('script'), false).queries).toEqual(['(min-width: 48rem)']);
  });

  it('carries the nonce the content security policy asks of an inline script', () => {
    const { container } = render(<HoldPaintForFonts families={FAMILIES} nonce="n0nce" />);

    expect(container.querySelector('script')).toHaveAttribute('nonce', 'n0nce');
  });
});

describe('StartFontLoads', () => {
  // Without a preload a font is asked for only when the first layout meets text set in it. Asking as the body
  // opens gets it sooner, and a font already in the cache is there before that layout.
  it('asks for each family on a phone', () => {
    const { container } = render(<StartFontLoads families={FAMILIES} />);

    expect(run(container.querySelector('script'), false)).toEqual({ loads: LOADS, queries: [] });
  });

  it('carries the nonce the content security policy asks of an inline script', () => {
    const { container } = render(<StartFontLoads families={FAMILIES} nonce="n0nce" />);

    expect(container.querySelector('script')).toHaveAttribute('nonce', 'n0nce');
  });

  // The family is written into a script element: a `<` in it could close the element early.
  it('writes no less-than sign into the script', () => {
    const { container } = render(<StartFontLoads families={['</script><p>']} />);

    expect(run(container.querySelector('script'), false).loads).toEqual(['1em </script><p>']);
  });
});
