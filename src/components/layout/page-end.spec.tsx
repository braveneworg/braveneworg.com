/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render } from '@testing-library/react';

import { PageEnd, WaitForPageEnd } from './page-end';

/** The links in the head that hold the first paint for an element, by the `href` each names. */
const holds = (): (string | null)[] =>
  [...document.head.querySelectorAll('link[rel="expect"][blocking="render"]')].map((link) => link.getAttribute('href'));

describe('WaitForPageEnd', () => {
  // React moves a `<link>` to the head wherever it is rendered, and the hold only counts there: a browser
  // takes one that arrives after the body has started for nothing.
  it('holds the first paint from the head', () => {
    render(<WaitForPageEnd />);

    expect(holds()).toEqual(['#page-end']);
  });

  it('holds it for the element PageEnd renders', () => {
    const { container } = render(
      <>
        <WaitForPageEnd />
        <PageEnd />
      </>
    );

    expect(holds()).toEqual([`#${container.lastElementChild?.id}`]);
  });
});

describe('PageEnd', () => {
  it('marks the end of the page with nothing to see or read', () => {
    const { container } = render(<PageEnd />);

    expect(container.innerHTML).toBe('<span id="page-end" hidden=""></span>');
  });
});
