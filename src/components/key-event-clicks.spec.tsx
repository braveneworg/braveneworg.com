/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { fireEvent, render, screen } from '@testing-library/react';

import { KeyEventClicks } from './key-event-clicks';

const gtag = vi.fn();

/** The key events sent so far, by name. */
const sent = (): unknown[] => gtag.mock.calls.map(([, name]) => name as unknown);

const renderPage = (): ReturnType<typeof render> =>
  render(
    <>
      <KeyEventClicks />
      <a href="tel:+19195550100">
        <svg aria-hidden="true" data-testid="handset" />
        <span>Call</span>
      </a>
      <a href="mailto:web@example.com">Email us</a>
      <a href="/audit">Request a website audit</a>
      <a href="/quote">Request a quote</a>
      <a href="/services">Services</a>
      <a href="tel:+19195550101" onClick={(event) => event.stopPropagation()}>
        Call the other line
      </a>
      <button type="button">Menu</button>
    </>
  );

describe('KeyEventClicks', () => {
  beforeEach(() => {
    gtag.mockClear();
    Reflect.set(globalThis, 'gtag', gtag);
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'gtag');
  });

  it.each([
    ['Call', 'phone_call_click'],
    ['Email us', 'email_click'],
    ['Request a website audit', 'audit_cta_click'],
    ['Request a quote', 'quote_cta_click'],
  ])('sends the key event of a press on "%s"', (name, event) => {
    renderPage();

    fireEvent.click(screen.getByRole('link', { name }));

    expect(gtag.mock.calls).toEqual([['event', event, {}]]);
  });

  // A press lands on whatever is drawn inside the link: an icon, a span.
  it('counts a press on something inside the link', () => {
    renderPage();

    fireEvent.click(screen.getByTestId('handset'));

    expect(sent()).toEqual(['phone_call_click']);
  });

  it('sends nothing for a link that is no conversion', () => {
    renderPage();

    fireEvent.click(screen.getByRole('link', { name: 'Services' }));

    expect(sent()).toEqual([]);
  });

  it('sends nothing for a press outside any link', () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Menu' }));

    expect(sent()).toEqual([]);
  });

  // The press is heard on its way down, so a link whose own handler keeps
  // it from travelling back up is counted like any other.
  it('counts a press the link itself stops', () => {
    renderPage();

    fireEvent.click(screen.getByRole('link', { name: 'Call the other line' }));

    expect(sent()).toEqual(['phone_call_click']);
  });

  it('stops listening once it is gone from the page', () => {
    const { rerender } = renderPage();
    rerender(<a href="tel:+19195550100">Call</a>);

    fireEvent.click(screen.getByRole('link', { name: 'Call' }));

    expect(sent()).toEqual([]);
  });

  it('draws nothing', () => {
    const { container } = render(<KeyEventClicks />);

    expect(container.innerHTML).toBe('');
  });
});
