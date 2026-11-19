import { Resend } from 'resend';

import { EmailService } from './EmailService';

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

  it('sends the owner the request, replying to the requester', async () => {
    await EmailService.sendOwnerNotification(REQUEST, { captchaVerified: true, amount: 250 });

    expect(send.mock.calls[0]?.[0]).toMatchObject({
      from: 'Brave New Org <audits@example.com>',
      to: 'owner@example.com',
      replyTo: 'pat@example.com',
      subject: 'New audit request: North Carolina Pro Services',
    });
  });

  it('flags an unverified request in the subject, before the owner replies', async () => {
    await EmailService.sendOwnerNotification(REQUEST, { captchaVerified: false, amount: 250 });

    expect(send.mock.calls[0]?.[0].subject).toBe(
      'New audit request (captcha not verified): North Carolina Pro Services'
    );
  });

  it('passes the promo code on to the owner’s template', async () => {
    const promo = { code: 'EAKWTMC', percent: 33 };
    await EmailService.sendOwnerNotification(REQUEST, { captchaVerified: true, amount: 167.5, promo });

    expect(send.mock.calls[0]?.[0].react.props).toMatchObject({ amount: 167.5, promo });
  });

  it('renders each email from its React template', async () => {
    await EmailService.sendOwnerNotification(REQUEST, { captchaVerified: true, amount: 250 });

    expect(send.mock.calls[0]?.[0].react).toBeTruthy();
  });

  it('uses the configured Resend key', async () => {
    await EmailService.sendOwnerNotification(REQUEST, { captchaVerified: true, amount: 250 });

    expect(Resend).toHaveBeenCalledWith('re_test_placeholder');
  });

  it('throws when Resend reports an error', async () => {
    send.mockResolvedValueOnce({ data: null, error: { message: 'domain not verified', name: 'validation_error' } });

    await expect(EmailService.sendOwnerNotification(REQUEST, { captchaVerified: true, amount: 250 })).rejects.toThrow(
      'Resend: domain not verified'
    );
  });

  it('throws when an address is not configured', async () => {
    vi.stubEnv('AUDIT_NOTIFY_EMAIL', undefined);

    await expect(EmailService.sendOwnerNotification(REQUEST, { captchaVerified: true, amount: 250 })).rejects.toThrow(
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
