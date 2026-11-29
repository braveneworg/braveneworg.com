/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { fireEvent, render, screen } from '@testing-library/react';

import { AuditsFullIntercept } from './audits-full-intercept';

vi.mock('@/components/forms/audits-full', () => ({
  AuditsFull: ({
    heading,
    message,
    turnstileSiteKey,
    nonce,
  }: {
    heading?: string;
    message: string;
    turnstileSiteKey: string;
    nonce?: string;
  }) => (
    <section
      aria-label="Audits full"
      data-heading={heading}
      data-message={message}
      data-site-key={turnstileSiteKey}
      data-nonce={nonce}
    />
  ),
}));

const FULL = { heading: 'Audits are full right now', message: 'Every audit slot is taken. Leave your email.' };

/** A page with links, and the island beside them as the layout renders it. */
const renderPage = (): ReturnType<typeof render> =>
  render(
    <>
      <a href="/audit">
        <span>Request a website audit</span>
      </a>
      <a href="/audit?utm_source=blog#form">Get an audit</a>
      <a href={`/audit/pay/${'a'.repeat(64)}`}>Pay for your audit</a>
      <a href="/services">Services</a>
      <a href="https://example.com/audit">Someone else’s audit</a>
      <a href="/audit" target="_blank" rel="noreferrer">
        Audit in a new tab
      </a>
      <button type="button">Not a link</button>
      <AuditsFullIntercept {...FULL} turnstileSiteKey="1x00000000000000000000AA" nonce="nonce-1" />
    </>
  );

/** Clicks and reports whether the browser would still have followed the link. */
const click = (element: Element, init: MouseEventInit = {}): boolean =>
  fireEvent.click(element, { button: 0, ...init });

const dialog = (): HTMLElement => screen.getByRole('dialog', { hidden: true });

describe('AuditsFullIntercept', () => {
  // happy-dom would try to load the page a followed link names.
  const stopNavigation = (event: Event): void => event.preventDefault();

  beforeEach(() => {
    document.addEventListener('click', stopNavigation);
  });

  afterEach(() => {
    document.removeEventListener('click', stopNavigation);
  });

  it('leaves the page alone until a link to the audit page is pressed', () => {
    renderPage();

    expect({
      open: dialog().hasAttribute('open'),
      body: screen.queryByRole('region', { name: 'Audits full' }),
    }).toEqual({ open: false, body: null });
  });

  // Decision: while audits are full, every link to the audit page opens the
  // waitlist modal instead, with the address in the browser unchanged.
  it('opens the waitlist dialog instead of following a link to the audit page', async () => {
    renderPage();

    const followed = click(screen.getByRole('link', { name: 'Request a website audit' }));

    expect({
      followed,
      open: screen.getByRole('dialog', { name: FULL.heading }).hasAttribute('open'),
      body: (await screen.findByRole('region', { name: 'Audits full' })).getAttribute('data-message'),
    }).toEqual({ followed: false, open: true, body: FULL.message });
  });

  // The press lands on whatever is inside the link: its text, an icon.
  it('recognises the link from a press on something inside it', () => {
    renderPage();

    expect(click(screen.getByText('Request a website audit'))).toBe(false);
  });

  it('recognises a link to the audit page that carries a query and a hash', () => {
    renderPage();

    expect(click(screen.getByRole('link', { name: 'Get an audit' }))).toBe(false);
  });

  // The dialog's title is the owner's heading, so the body does not repeat it.
  it('hands the body the message, the Turnstile key and the nonce, and no second heading', async () => {
    renderPage();
    click(screen.getByRole('link', { name: 'Request a website audit' }));
    const body = await screen.findByRole('region', { name: 'Audits full' });

    expect({
      heading: body.getAttribute('data-heading'),
      siteKey: body.getAttribute('data-site-key'),
      nonce: body.getAttribute('data-nonce'),
    }).toEqual({ heading: null, siteKey: '1x00000000000000000000AA', nonce: 'nonce-1' });
  });

  it.each([
    ['the pay page, where a requester returns from Stripe', 'Pay for your audit'],
    ['another page', 'Services'],
    ['another site', 'Someone else’s audit'],
    // The link was written to leave this tab alone; a dialog here would not be what was asked for.
    ['a link that opens a new tab', 'Audit in a new tab'],
  ])('follows a link to %s as usual', (_name, name) => {
    renderPage();
    document.removeEventListener('click', stopNavigation);
    const followed: boolean[] = [];
    const watch = (event: Event): void => {
      followed.push(!event.defaultPrevented);
      event.preventDefault();
    };
    document.addEventListener('click', watch);

    click(screen.getByRole('link', { name }));
    document.removeEventListener('click', watch);

    expect({ followed, open: dialog().hasAttribute('open') }).toEqual({ followed: [true], open: false });
  });

  // A press meant to open a new tab or window, or to download, is the visitor's choice to leave this page be.
  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['Cmd', { metaKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['the middle button', { button: 1 }],
  ])('leaves a press with %s to the browser', (_name, init) => {
    renderPage();
    document.removeEventListener('click', stopNavigation);
    const followed: boolean[] = [];
    const watch = (event: Event): void => {
      followed.push(!event.defaultPrevented);
      event.preventDefault();
    };
    document.addEventListener('click', watch);

    click(screen.getByRole('link', { name: 'Request a website audit' }), init);
    document.removeEventListener('click', watch);

    expect({ followed, open: dialog().hasAttribute('open') }).toEqual({ followed: [true], open: false });
  });

  // A click can be sent to the document itself, which is no element and sits inside no link.
  it('ignores a press that landed on no element', () => {
    renderPage();

    click(document as unknown as Element);

    expect(dialog().hasAttribute('open')).toBe(false);
  });

  it('ignores a press on anything that is not a link', () => {
    renderPage();

    click(screen.getByRole('button', { name: 'Not a link' }));

    expect(dialog().hasAttribute('open')).toBe(false);
  });

  // The phone menu closes itself from a handler on its links. The press has
  // to reach it, so the intercept cancels the navigation and nothing else.
  it('lets the press go on to the link’s own handlers', () => {
    renderPage();
    const link = screen.getByRole('link', { name: 'Request a website audit' });
    const heard = vi.fn();
    link.addEventListener('click', heard);

    click(link);

    expect(heard).toHaveBeenCalledOnce();
  });

  // Next's own link handler gives way to a press that is already cancelled,
  // and it listens after this one only if this one listens on the way down.
  it('cancels the navigation before the link’s own handlers hear the press', () => {
    renderPage();
    const link = screen.getByRole('link', { name: 'Request a website audit' });
    const cancelled: boolean[] = [];
    link.addEventListener('click', (event) => cancelled.push(event.defaultPrevented));

    click(link);

    expect(cancelled).toEqual([true]);
  });

  it('closes from its close button and opens again on the next press', async () => {
    renderPage();
    const link = screen.getByRole('link', { name: 'Request a website audit' });
    click(link);
    await screen.findByRole('region', { name: 'Audits full' });

    click(screen.getByRole('button', { name: 'Close' }));
    const closed = dialog().hasAttribute('open');
    click(link);

    expect({ closed, reopened: dialog().hasAttribute('open') }).toEqual({ closed: false, reopened: true });
  });

  it('stops listening once it is gone from the page', () => {
    const { unmount } = renderPage();
    unmount();
    const link = document.createElement('a');
    link.href = '/audit';
    document.body.append(link);
    const cancelled: boolean[] = [];
    link.addEventListener('click', (event) => cancelled.push(event.defaultPrevented));

    click(link);
    link.remove();

    expect(cancelled).toEqual([false]);
  });
});
