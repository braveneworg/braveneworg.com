// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render } from '@react-email/components';

import { AuditConfirmationEmail } from './audit-confirmation';
import { AuditOwnerEmail } from './audit-owner';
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
const PAY_URL = 'https://www.braveneworg.com/audit/pay/abc123';
const PROMO = { code: 'EAKWTMC', percent: 33 };

describe('AuditOwnerEmail', () => {
  it('lists every field the requester sent', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified amount={250} />, { plainText: true });

    expect(Object.values(REQUEST).every((value) => text.includes(value))).toBe(true);
  });

  it('says when an optional field was left empty', async () => {
    const text = await render(
      <AuditOwnerEmail {...REQUEST} phone={null} message={null} captchaVerified amount={250} />,
      { plainText: true }
    );

    expect(text.match(/not given/g)).toHaveLength(2);
  });

  it('warns when the captcha was not verified, and that the requester was not emailed', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified={false} amount={250} />, {
      plainText: true,
    });

    expect(text).toContain(
      'Captcha not verified: this request came in without the Turnstile check (JavaScript was off, or a script left it out). The requester was not emailed. Check the details before replying.'
    );
  });

  it('carries no warning for a verified request', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified amount={250} />, { plainText: true });

    expect(text).not.toContain('Captcha not verified');
  });

  it('names the promo code and the discounted price when the request holds one', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified amount={167.5} promo={PROMO} />, {
      plainText: true,
    });

    expect(text).toContain('The requester has a link to pay $167.50 with promo code EAKWTMC (33% off)');
  });

  it('says nothing about a code when there is none', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified amount={250} />, { plainText: true });

    expect(text).not.toContain('promo code');
  });

  // Decision: an unpaid request is a lead to call; the video is owed only once paid.
  it('tells the owner the request is unpaid and what that means', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified amount={250} />, { plainText: true });

    expect(text).toContain(
      'Not paid yet. The requester has a link to pay $250; you will get another email when the payment lands. Until then this is a lead to call, not a video to record.'
    );
  });
});

describe('AuditConfirmationEmail', () => {
  const email = (): Promise<string> =>
    render(<AuditConfirmationEmail {...REQUEST} payUrl={PAY_URL} amount={250} />, { plainText: true });

  it('greets the requester and asks for the payment', async () => {
    const text = await email();

    expect([text.includes('Hi Pat Owner'), text.includes('Pay $250 to confirm it')]).toEqual([true, true]);
  });

  it('names the promo code and the discounted price when the request holds one', async () => {
    const text = await render(<AuditConfirmationEmail {...REQUEST} payUrl={PAY_URL} amount={167.5} promo={PROMO} />, {
      plainText: true,
    });

    expect(text).toContain('Pay $167.50 with promo code EAKWTMC (33% off) to confirm it');
  });

  it('links the pay page, so a closed tab is not the end of it', async () => {
    expect(await email()).toContain(PAY_URL);
  });

  // Decision: the two business days run from payment, not from the request.
  it('makes the business-plan promise conditional on payment', async () => {
    expect(await email()).toContain(
      'Once paid, you will get a recorded video of https://ncpsweb.com within 2 business days'
    );
  });

  it('is signed with the legal name', async () => {
    expect(await email()).toContain('Brave New Org, LLC · Wake Forest, North Carolina · www.braveneworg.com');
  });
});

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
      <AuditOwnerEmail key="owner" {...REQUEST} captchaVerified amount={250} />,
      <AuditConfirmationEmail key="confirmation" {...REQUEST} payUrl={PAY_URL} amount={250} />,
      <AuditPaidEmail key="paid" {...REQUEST} amount={250} />,
      <AuditPaidOwnerEmail key="paid-owner" {...REQUEST} amount={250} paidAt={paidAt} />,
    ];
    const rendered = await Promise.all(emails.map((email) => render(email)));

    expect(rendered.map((html) => html.includes('alt="Brave New Org, LLC"'))).toEqual([true, true, true, true]);
  });
});
