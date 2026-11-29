/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render } from '@react-email/components';

import { AuditPaidEmail } from './audit-paid';
import { AuditPaidOwnerEmail } from './audit-paid-owner';

const REQUEST = {
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  contactName: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'The site is slow on my phone.',
};
const PROMO = { code: 'EAKWTMC', percent: 33 };

describe('AuditPaidEmail', () => {
  const email = (): Promise<string> => render(<AuditPaidEmail {...REQUEST} amount={250} />, { plainText: true });

  it('confirms the payment and makes the promise outright', async () => {
    expect(await email()).toContain(
      'Your $250 payment for the North Carolina Pro Services website audit went through. You will get a recorded video of https://ncpsweb.com within 2 business days'
    );
  });

  // Decision: Stripe's receipt is the receipt; this email does not pretend to be one.
  it('points at the Stripe receipt instead of being one', async () => {
    expect(await email()).toContain('Stripe sends your receipt separately.');
  });

  it('is signed with the legal name', async () => {
    expect(await email()).toContain('Brave New Org, LLC · Wake Forest, North Carolina · www.braveneworg.com');
  });
});

describe('AuditPaidOwnerEmail', () => {
  const email = (): Promise<string> =>
    render(<AuditPaidOwnerEmail {...REQUEST} amount={250} paidAt="2026-11-08T17:05:00.000Z" />, {
      plainText: true,
    });

  it('tells the owner a video is owed, from when, in the owner’s time zone', async () => {
    expect(await email()).toContain(
      'North Carolina Pro Services paid $250 for a website audit of https://ncpsweb.com on Sunday, November 8, 2026 at 12:05 PM. The recorded video is due within 2 business days.'
    );
  });

  it('gives the owner the contact details', async () => {
    const text = await email();

    expect(['Pat Owner', 'pat@example.com', '(919) 555-0100'].every((value) => text.includes(value))).toBe(true);
  });

  // Decision: this is the owner's one email about an audit. It carries what
  // the requester wrote, so the video can be planned without opening the admin.
  it('says what is bothering the requester about their site', async () => {
    expect(await email()).toContain('What’s bothering them: The site is slow on my phone.');
  });

  it('says when the requester wrote nothing', async () => {
    const text = await render(
      <AuditPaidOwnerEmail {...REQUEST} message={null} amount={250} paidAt="2026-11-08T17:05:00.000Z" />,
      { plainText: true }
    );

    expect(text).toContain('What’s bothering them: not given');
  });

  it('names the promo code when the request was stored with one', async () => {
    const text = await render(
      <AuditPaidOwnerEmail {...REQUEST} amount={167.5} promo={PROMO} paidAt="2026-11-08T17:05:00.000Z" />,
      { plainText: true }
    );

    expect(text).toContain(
      'North Carolina Pro Services paid $167.50 with promo code EAKWTMC (33% off) for a website audit'
    );
  });

  it('says nothing about a code when there is none', async () => {
    expect(await email()).not.toContain('promo code');
  });

  it('says when the phone was left empty', async () => {
    const text = await render(
      <AuditPaidOwnerEmail {...REQUEST} phone={null} amount={250} paidAt="2026-11-08T17:05:00.000Z" />,
      { plainText: true }
    );

    expect(text).toContain('Phone: not given');
  });
});

// One shell for every email: the logo in the header is the sign it is worn.
describe('the audit emails', () => {
  it('all wear the branded shell', async () => {
    const paidAt = '2026-11-08T17:05:00.000Z';
    const emails = [
      <AuditPaidEmail key="paid" {...REQUEST} amount={250} />,
      <AuditPaidOwnerEmail key="paid-owner" {...REQUEST} amount={250} paidAt={paidAt} />,
    ];
    const rendered = await Promise.all(emails.map((email) => render(email)));

    expect(rendered.map((html) => html.includes('alt="Brave New Org, LLC"'))).toEqual([true, true]);
  });
});
