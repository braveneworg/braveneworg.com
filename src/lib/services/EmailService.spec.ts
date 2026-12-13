/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Resend } from 'resend';

import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';

import { EmailService } from './EmailService';

vi.mock('server-only', () => ({}));
// The public email: where a quote request and word of a Stripe payment go.
vi.mock('@/lib/repositories/GlobalsRepository', () => ({
  GlobalsRepository: { siteSettings: vi.fn(async () => ({ email: 'web@example.com' })) },
}));

const send = vi.fn();

// A class, because the service calls `new Resend(key)`.
vi.mock('resend', () => ({
  Resend: vi.fn(
    class {
      emails = { send };
    }
  ),
}));

const PAID = { amount: 250, paidAt: '2026-11-08T17:05:00.000Z' };

const REQUEST = {
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  contactName: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'The site is slow on my phone.',
};

describe('EmailService', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test_placeholder');
    vi.stubEnv('AUDIT_NOTIFY_EMAIL', 'owner@example.com');
    vi.stubEnv('EMAIL_FROM', 'Brave New Org <audits@example.com>');
    send.mockResolvedValue({ data: { id: 'email-1' }, error: null });
  });

  // Decision: an audit emails the owner once, when it is paid. This email is
  // then all the owner is told, so it carries what the requester wrote and
  // the promo code the request was stored with.
  it('passes the requester’s message and the request’s promo code on to the owner’s paid template', async () => {
    await EmailService.sendOwnerPaidNotification(
      { ...REQUEST, promo: { code: 'EAKWTMC', percent: 33 } },
      { ...PAID, amount: 167.5 }
    );

    const { message, amount, promo } = send.mock.calls[0]?.[0].react.props ?? {};

    expect({ message, amount, promo }).toEqual({
      message: 'The site is slow on my phone.',
      amount: 167.5,
      promo: { code: 'EAKWTMC', percent: 33 },
    });
  });

  it('passes no promo code on for a request stored without one', async () => {
    await EmailService.sendOwnerPaidNotification(REQUEST, PAID);

    expect(send.mock.calls[0]?.[0].react.props.promo).toBeUndefined();
  });

  it('renders each email from its React template', async () => {
    await EmailService.sendOwnerPaidNotification(REQUEST, PAID);

    expect(send.mock.calls[0]?.[0].react).toBeTruthy();
  });

  it('uses the configured Resend key', async () => {
    await EmailService.sendOwnerPaidNotification(REQUEST, PAID);

    expect(Resend).toHaveBeenCalledWith('re_test_placeholder');
  });

  it('throws when Resend reports an error', async () => {
    send.mockResolvedValueOnce({ data: null, error: { message: 'domain not verified', name: 'validation_error' } });

    await expect(EmailService.sendOwnerPaidNotification(REQUEST, PAID)).rejects.toThrow('Resend: domain not verified');
  });

  it('throws when an address is not configured', async () => {
    vi.stubEnv('AUDIT_NOTIFY_EMAIL', undefined);

    await expect(EmailService.sendOwnerPaidNotification(REQUEST, PAID)).rejects.toThrow(
      'AUDIT_NOTIFY_EMAIL is not set'
    );
  });

  it('confirms a payment to the requester', async () => {
    await EmailService.sendRequesterPaidConfirmation(REQUEST, PAID);

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      to: 'pat@example.com',
      subject: 'Your website audit is confirmed',
    });
  });

  it('tells the owner a video is owed, replying to the requester', async () => {
    await EmailService.sendOwnerPaidNotification(REQUEST, PAID);

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      from: 'Brave New Org <audits@example.com>',
      to: 'owner@example.com',
      replyTo: 'pat@example.com',
      subject: 'Paid: record the video for North Carolina Pro Services',
    });
  });
});

const MESSAGE = {
  name: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'Can you take on a site rebuild this winter?',
};

describe('EmailService.sendContactMessage', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test_placeholder');
    vi.stubEnv('CONTACT_NOTIFY_EMAIL', 'admin@example.com');
    vi.stubEnv('EMAIL_FROM', 'Brave New Org <audits@example.com>');
    send.mockResolvedValue({ data: { id: 'email-2' }, error: null });
  });

  // Its own address, not the audit one: the owner routes the two differently.
  it('sends the message to the contact address, replying to the requester', async () => {
    await EmailService.sendContactMessage(MESSAGE);

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      from: 'Brave New Org <audits@example.com>',
      to: 'admin@example.com',
      replyTo: 'pat@example.com',
      subject: 'New contact message from Pat Owner',
    });
  });

  it('renders the email from its React template', async () => {
    await EmailService.sendContactMessage(MESSAGE);

    expect(send.mock.calls[0]?.[0].react).toBeTruthy();
  });

  it('throws when the contact address is not configured', async () => {
    vi.stubEnv('CONTACT_NOTIFY_EMAIL', undefined);

    await expect(EmailService.sendContactMessage(MESSAGE)).rejects.toThrow('CONTACT_NOTIFY_EMAIL is not set');
  });
});

const QUOTE = {
  firstName: 'Pat',
  lastName: 'Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  website: 'https://ncpsweb.com',
  message: 'A booking page for my salon, with online payments.',
};

describe('EmailService.sendQuoteRequest', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test_placeholder');
    vi.stubEnv('EMAIL_FROM', 'Brave New Org <audits@example.com>');
    vi.stubEnv('AUDIT_NOTIFY_EMAIL', '');
    vi.stubEnv('CONTACT_NOTIFY_EMAIL', '');
    send.mockResolvedValue({ data: { id: 'email-5' }, error: null });
  });

  // Decision: a quote request is delivered to the public email from Site
  // settings. No variable names the address.
  it('sends the request to the public email, replying to the requester', async () => {
    await EmailService.sendQuoteRequest(QUOTE);

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      from: 'Brave New Org <audits@example.com>',
      to: 'web@example.com',
      replyTo: 'pat@example.com',
      subject: 'New quote request from Pat Owner',
    });
  });

  it('hands the template every field the requester sent', async () => {
    await EmailService.sendQuoteRequest(QUOTE);

    expect(send.mock.calls[0]?.[0].react.props).toEqual(QUOTE);
  });

  // A caller treats this as it does a failed send: the request is stored, and the failure is logged.
  it('throws when the public email cannot be read, sending nothing', async () => {
    vi.mocked(GlobalsRepository.siteSettings).mockRejectedValueOnce(new Error('database unavailable'));

    await expect(EmailService.sendQuoteRequest(QUOTE)).rejects.toThrow('database unavailable');
    expect(send).not.toHaveBeenCalled();
  });

  it('throws what Resend reports, for the action to log', async () => {
    send.mockResolvedValue({ data: null, error: { message: 'domain not verified' } });

    await expect(EmailService.sendQuoteRequest(QUOTE)).rejects.toThrow('Resend: domain not verified');
  });
});

const OFFERED = { code: 'EAKWTMC', percent: 33, tiered: true };

describe('EmailService promo codes', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test_placeholder');
    vi.stubEnv('PROMO_NOTIFY_EMAIL', 'admin@example.com');
    vi.stubEnv('EMAIL_FROM', 'Brave New Org <audits@example.com>');
    send.mockResolvedValue({ data: { id: 'email-3' }, error: null });
  });

  it('sends the visitor their code', async () => {
    await EmailService.sendPromoCode('pat@example.com', OFFERED);

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      from: 'Brave New Org <audits@example.com>',
      to: 'pat@example.com',
      subject: 'Your promo code for a website audit',
    });
  });

  // Its own address: the owner follows these up apart from leads and messages.
  it('tells the promo address who asked, replying to them', async () => {
    await EmailService.sendPromoCodeRequested('pat@example.com', OFFERED);

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      to: 'admin@example.com',
      replyTo: 'pat@example.com',
      subject: 'Promo code requested by pat@example.com',
    });
  });

  it('throws when the promo address is not configured', async () => {
    vi.stubEnv('PROMO_NOTIFY_EMAIL', undefined);

    await expect(EmailService.sendPromoCodeRequested('pat@example.com', OFFERED)).rejects.toThrow(
      'PROMO_NOTIFY_EMAIL is not set'
    );
  });
});

const ENTRY = { email: 'pat@example.com', phone: '(919) 555-0100' };

describe('EmailService.sendWaitlistEntry', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test_placeholder');
    vi.stubEnv('AUDIT_NOTIFY_EMAIL', 'owner@example.com');
    vi.stubEnv('EMAIL_FROM', 'Brave New Org <audits@example.com>');
    send.mockResolvedValue({ data: { id: 'email-4' }, error: null });
  });

  // Decision: the waitlist shares the audit form's notification address; there is no new variable to set.
  it('tells the audit address who is waiting, replying to them', async () => {
    await EmailService.sendWaitlistEntry(ENTRY, { repeat: false });

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      from: 'Brave New Org <audits@example.com>',
      to: 'owner@example.com',
      replyTo: 'pat@example.com',
      subject: 'Waitlist: pat@example.com wants an audit',
    });
  });

  it('passes the entry and whether it is a repeat on to the template', async () => {
    await EmailService.sendWaitlistEntry(ENTRY, { repeat: true });

    expect(send.mock.calls[0]?.[0].react.props).toEqual({ ...ENTRY, repeat: true });
  });

  it('throws when the audit address is not configured', async () => {
    vi.stubEnv('AUDIT_NOTIFY_EMAIL', undefined);

    await expect(EmailService.sendWaitlistEntry(ENTRY, { repeat: false })).rejects.toThrow(
      'AUDIT_NOTIFY_EMAIL is not set'
    );
  });
});

const SENDER = {
  businessName: 'Brave New Org, LLC',
  ownerName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'web@example.com',
};

const INVOICE = {
  number: 'INV-1001',
  status: 'sent' as const,
  from: SENDER,
  clientName: 'Casey Client',
  lineItems: [{ key: 'line-1', description: 'Launch Site, deposit', amount: 1200 }],
  total: 1200,
  amountOwed: 1200,
  overdue: false,
  dateSent: '2026-11-22T20:00:00.000Z',
  dateDue: '2026-11-29T12:00:00.000Z',
};

const ESTIMATE = {
  number: 'EST-1003',
  status: 'sent' as const,
  from: SENDER,
  clientName: 'Casey Client',
  lineItems: [{ key: 'line-1', description: 'Launch Site', amount: 2400 }],
  total: 2400,
  dateSent: '2026-11-20T18:00:00.000Z',
};

const INVOICE_URL = `https://www.example.com/invoice/${'a'.repeat(64)}`;

describe('EmailService invoicing', () => {
  beforeEach(() => {
    vi.stubEnv('RESEND_API_KEY', 're_test_placeholder');
    vi.stubEnv('EMAIL_FROM', 'Brave New Org <audits@example.com>');
    vi.stubEnv('AUDIT_NOTIFY_EMAIL', '');
    send.mockResolvedValue({ data: { id: 'email-6' }, error: null });
  });

  // The client's address is typed on the document, and a reply reaches the owner at the public email the
  // document was sent with.
  it('sends an invoice to its client, replying to the address the invoice is from', async () => {
    await EmailService.sendInvoice(INVOICE, { to: 'casey@example.com', url: INVOICE_URL });

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      to: 'casey@example.com',
      replyTo: 'web@example.com',
      subject: 'Invoice INV-1001 from Brave New Org, LLC',
    });
  });

  it('hands the invoice template the invoice and the link to its page', async () => {
    await EmailService.sendInvoice(INVOICE, { to: 'casey@example.com', url: INVOICE_URL });

    expect(send.mock.calls[0]?.[0].react.props).toEqual({ invoice: INVOICE, url: INVOICE_URL });
  });

  it('sends an estimate to its client, replying to the address the estimate is from', async () => {
    await EmailService.sendEstimate(ESTIMATE, { to: 'casey@example.com', url: 'https://www.example.com/estimate/b' });

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      to: 'casey@example.com',
      replyTo: 'web@example.com',
      subject: 'Estimate EST-1003 from Brave New Org, LLC',
    });
  });

  it('hands the estimate template the estimate and the link to its page', async () => {
    await EmailService.sendEstimate(ESTIMATE, { to: 'casey@example.com', url: 'https://www.example.com/estimate/b' });

    expect(send.mock.calls[0]?.[0].react.props).toEqual({
      estimate: ESTIMATE,
      url: 'https://www.example.com/estimate/b',
    });
  });

  it('sends the client a receipt when their invoice becomes paid', async () => {
    await EmailService.sendInvoiceReceipt(INVOICE, { to: 'casey@example.com', url: INVOICE_URL });

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      to: 'casey@example.com',
      replyTo: 'web@example.com',
      subject: 'Receipt for invoice INV-1001',
    });
  });

  // Decision: word that Stripe collected an invoice goes to the public email in Site settings. No variable names
  // the address.
  it('tells the owner Stripe collected an invoice, at the public email, replying to the client', async () => {
    await EmailService.sendInvoicePaidNotice(INVOICE, {
      replyTo: 'casey@example.com',
      amount: 1200,
      paidAt: '2026-11-27T21:30:00.000Z',
    });

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      to: 'web@example.com',
      replyTo: 'casey@example.com',
      subject: 'Paid: invoice INV-1001',
    });
  });

  it('hands the owner’s template the invoice, the amount and when', async () => {
    await EmailService.sendInvoicePaidNotice(INVOICE, {
      replyTo: 'casey@example.com',
      amount: 1200,
      paidAt: '2026-11-27T21:30:00.000Z',
    });

    expect(send.mock.calls[0]?.[0].react.props).toEqual({
      invoice: INVOICE,
      amount: 1200,
      paidAt: '2026-11-27T21:30:00.000Z',
      conflict: undefined,
    });
  });

  // Stripe collected an invoice that was already paid or cancelled: the subject has to stand out from a plain "Paid".
  it('heads the notice differently when the invoice was no longer payable', async () => {
    await EmailService.sendInvoicePaidNotice(INVOICE, {
      replyTo: 'casey@example.com',
      amount: 1200,
      paidAt: '2026-11-27T21:30:00.000Z',
      conflict: 'cancelled',
    });

    expect({
      subject: send.mock.calls[0]?.[0].subject,
      conflict: send.mock.calls[0]?.[0].react.props.conflict,
    }).toEqual({ subject: 'Check invoice INV-1001: Stripe collected a payment', conflict: 'cancelled' });
  });

  it('throws what Resend reports, for the caller to say so', async () => {
    send.mockResolvedValue({ data: null, error: { message: 'domain not verified' } });

    await expect(EmailService.sendInvoice(INVOICE, { to: 'casey@example.com', url: INVOICE_URL })).rejects.toThrow(
      'Resend: domain not verified'
    );
  });
});
