/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { AuditsFull } from './audits-full';

vi.mock('./waitlist-form', () => ({
  WaitlistForm: ({
    turnstileSiteKey,
    nonce,
    prefill,
  }: {
    turnstileSiteKey: string;
    nonce?: string;
    prefill?: { email?: string; phone?: string };
  }) => (
    <form
      aria-label="Join the waitlist"
      data-site-key={turnstileSiteKey}
      data-nonce={nonce}
      data-prefill={JSON.stringify(prefill ?? null)}
    />
  ),
}));

const NOTICE = { heading: 'Audits are full right now', message: 'Every audit slot is taken. Leave your email.' };
const SITE_KEY = '1x00000000000000000000AA';

describe('AuditsFull', () => {
  // On a page the heading is the owner's own, one level below the page's h1.
  it('shows the owner’s heading as a second-level heading, and the message', () => {
    render(<AuditsFull {...NOTICE} turnstileSiteKey={SITE_KEY} />);

    expect({
      heading: screen.getByRole('heading', { level: 2 }).textContent,
      message: screen.getByText(NOTICE.message).tagName,
    }).toEqual({ heading: 'Audits are full right now', message: 'P' });
  });

  // Inside a dialog the title is the heading; saying it twice would read twice.
  it('leaves the heading out when it is handed none', () => {
    render(<AuditsFull message={NOTICE.message} turnstileSiteKey={SITE_KEY} />);

    expect({
      headings: screen.queryAllByRole('heading').length,
      message: screen.getByText(NOTICE.message).tagName,
    }).toEqual({ headings: 0, message: 'P' });
  });

  it('offers the waitlist form under the message, with the Turnstile key, the nonce and what was typed', () => {
    render(
      <AuditsFull {...NOTICE} turnstileSiteKey={SITE_KEY} nonce="nonce-1" prefill={{ email: 'pat@example.com' }} />
    );
    const form = screen.getByRole('form', { name: 'Join the waitlist' });

    expect({
      siteKey: form.getAttribute('data-site-key'),
      nonce: form.getAttribute('data-nonce'),
      prefill: form.getAttribute('data-prefill'),
      after: Boolean(screen.getByText(NOTICE.message).compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING),
    }).toEqual({ siteKey: SITE_KEY, nonce: 'nonce-1', prefill: '{"email":"pat@example.com"}', after: true });
  });
});
