/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RecordedMethod } from '@/lib/invoicing';
import { logger } from '@/lib/logger';
import { EstimatesRepository } from '@/lib/repositories/EstimatesRepository';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { EmailService } from '@/lib/services/EmailService';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import type { Estimate, Invoice, SiteSetting } from '@/payload-types';

import { type InvoicingResult, InvoicingService } from './InvoicingService';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/repositories/InvoicesRepository', () => ({
  InvoicesRepository: { create: vi.fn(), findById: vi.fn(), update: vi.fn() },
}));
vi.mock('@/lib/repositories/EstimatesRepository', () => ({
  EstimatesRepository: { create: vi.fn(), findById: vi.fn(), update: vi.fn() },
}));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { siteSettings: vi.fn() } }));
vi.mock('@/lib/services/EmailService', () => ({
  EmailService: { sendInvoice: vi.fn(), sendEstimate: vi.fn(), sendInvoiceReceipt: vi.fn() },
}));
vi.mock('@/lib/services/InvoicePaymentService', () => ({ InvoicePaymentService: { closeCheckout: vi.fn() } }));
vi.mock('@/lib/services/PromoCodeService', () => ({ PromoCodeService: { quote: vi.fn() } }));

const NOW = '2026-11-22T20:00:00.000Z';
const INVOICE_TOKEN = 'a'.repeat(64);
const ESTIMATE_TOKEN = 'b'.repeat(64);
const SENDER = {
  businessName: 'Brave New Org, LLC',
  ownerName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'web@example.com',
};
const SETTINGS = { id: 's1', ...SENDER, description: '', locality: 'Wake Forest', region: 'NC' } as SiteSetting;
const LINES = [
  { id: 'l1', description: 'Launch Site, deposit', amount: 1200, timeSpent: 6.5 },
  { id: 'l2', description: 'Online booking', amount: 375.5, timeSpent: null },
];

const DRAFT: Invoice = {
  id: 'i1',
  number: 'INV-1001',
  token: INVOICE_TOKEN,
  clientName: 'Casey Client',
  clientEmail: 'casey@example.com',
  lineItems: LINES,
  status: 'draft',
  updatedAt: '',
  createdAt: '',
};
const SENT: Invoice = {
  ...DRAFT,
  status: 'sent',
  dateSent: NOW,
  dateDue: '2026-11-29T12:00:00.000Z',
  from: SENDER,
};
const PAID: Invoice = {
  ...SENT,
  status: 'paid',
  payment: { method: 'check', paidAt: '2026-11-27T12:00:00.000Z', amount: 1575.5 },
};
const CANCELLED: Invoice = { ...SENT, status: 'cancelled' };

const ESTIMATE_DRAFT: Estimate = {
  id: 'e1',
  number: 'EST-1003',
  token: ESTIMATE_TOKEN,
  clientName: 'Casey Client',
  clientEmail: 'casey@example.com',
  lineItems: LINES,
  status: 'draft',
  updatedAt: '',
  createdAt: '',
};
const ESTIMATE_SENT: Estimate = { ...ESTIMATE_DRAFT, status: 'sent', dateSent: NOW, from: SENDER };
const ESTIMATE_CANCELLED: Estimate = { ...ESTIMATE_SENT, status: 'cancelled' };

const invoiceIs = (invoice: Invoice | null): void => {
  vi.mocked(InvoicesRepository.findById).mockResolvedValue(invoice);
};
const estimateIs = (estimate: Estimate | null): void => {
  vi.mocked(EstimatesRepository.findById).mockResolvedValue(estimate);
};
const invoiceWrites = (): number => vi.mocked(InvoicesRepository.update).mock.calls.length;
const estimateWrites = (): number => vi.mocked(EstimatesRepository.update).mock.calls.length;

// The clock is handed in, so no test moves the system's.
const AT = new Date(NOW);
const sendInvoice = (id: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'send', kind: 'invoice', id }, AT);
const sendInvoiceAgain = (id: string, email?: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'send-again', kind: 'invoice', id, email }, AT);
const cancelInvoice = (id: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'cancel', kind: 'invoice', id }, AT);
const duplicateInvoice = (id: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'duplicate', kind: 'invoice', id }, AT);
const recordPayment = (id: string, payment: { method: RecordedMethod; day: string }): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'record-payment', id, ...payment }, AT);
const sendEstimate = (id: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'send', kind: 'estimate', id }, AT);
const sendEstimateAgain = (id: string, email?: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'send-again', kind: 'estimate', id, email }, AT);
const cancelEstimate = (id: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'cancel', kind: 'estimate', id }, AT);
const duplicateEstimate = (id: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'duplicate', kind: 'estimate', id }, AT);
const invoiceFromEstimate = (id: string): Promise<InvoicingResult> =>
  InvoicingService.perform({ action: 'invoice-from-estimate', id }, AT);

describe('InvoicingService', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.example.com');
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue(SETTINGS);
    invoiceIs(DRAFT);
    estimateIs(ESTIMATE_DRAFT);
    // A write answers with the stored document as it would then read.
    vi.mocked(InvoicesRepository.update).mockImplementation(
      async (_id, data) => ({ ...(await InvoicesRepository.findById('i1')), ...data }) as Invoice
    );
    vi.mocked(EstimatesRepository.update).mockImplementation(
      async (_id, data) => ({ ...(await EstimatesRepository.findById('e1')), ...data }) as Estimate
    );
    vi.mocked(InvoicesRepository.create).mockImplementation(
      async (data) => ({ ...DRAFT, ...data, id: 'i2', number: 'INV-1002', token: 'c'.repeat(64) }) as Invoice
    );
    vi.mocked(EstimatesRepository.create).mockImplementation(
      async (data) => ({ ...ESTIMATE_DRAFT, ...data, id: 'e2', number: 'EST-1004', token: 'd'.repeat(64) }) as Estimate
    );
    vi.mocked(EmailService.sendInvoice).mockResolvedValue(undefined);
    vi.mocked(EmailService.sendEstimate).mockResolvedValue(undefined);
    vi.mocked(EmailService.sendInvoiceReceipt).mockResolvedValue(undefined);
    vi.mocked(InvoicePaymentService.closeCheckout).mockResolvedValue('closed');
    vi.mocked(PromoCodeService.quote).mockResolvedValue({ code: 'TWKWTMC', percent: 20, amount: 1260.4 });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('sendInvoice', () => {
    // The stamp: the moment, who it is from as Site settings read now, and the day it is due.
    it('marks the draft sent, stamped with the moment, the sender and a date due seven days on', async () => {
      await sendInvoice('i1');

      expect(InvoicesRepository.update).toHaveBeenCalledWith('i1', {
        status: 'sent',
        dateSent: NOW,
        dateDue: '2026-11-29T12:00:00.000Z',
        from: SENDER,
      });
    });

    it('keeps the date due the owner set before sending', async () => {
      invoiceIs({ ...DRAFT, dateDue: '2026-12-15T12:00:00.000Z' });

      await sendInvoice('i1');

      expect(vi.mocked(InvoicesRepository.update).mock.calls[0]?.[1].dateDue).toBe('2026-12-15T12:00:00.000Z');
    });

    it('emails the invoice to the client, with the link to its page', async () => {
      await sendInvoice('i1');

      expect(vi.mocked(EmailService.sendInvoice).mock.calls[0]).toEqual([
        expect.objectContaining({ number: 'INV-1001', status: 'sent', from: SENDER, total: 1575.5 }),
        { to: 'casey@example.com', url: `https://www.example.com/invoice/${INVOICE_TOKEN}` },
      ]);
    });

    it('tells the owner it went', async () => {
      expect(await sendInvoice('i1')).toEqual({
        ok: true,
        message: 'INV-1001 was sent to casey@example.com.',
      });
    });

    // The Redemption: a code the owner placed is taken when the invoice is sent, at the percent it is worth then.
    it('takes the promo code the owner placed, at what it is worth against the total', async () => {
      invoiceIs({ ...DRAFT, promoCode: 'TWKWTMC' });

      await sendInvoice('i1');

      expect({
        quoted: vi.mocked(PromoCodeService.quote).mock.calls[0],
        promo: vi.mocked(InvoicesRepository.update).mock.calls[0]?.[1].promo,
      }).toEqual({ quoted: ['TWKWTMC', 1575.5], promo: { code: 'TWKWTMC', percent: 20 } });
    });

    it('asks about no code for an invoice the owner placed none on', async () => {
      await sendInvoice('i1');

      expect(vi.mocked(PromoCodeService.quote).mock.calls.length).toBe(0);
    });

    // Never a silent full price: a code that is unknown or switched off stops the send.
    it('refuses to send with a promo code that is not switched on, and changes nothing', async () => {
      invoiceIs({ ...DRAFT, promoCode: 'TWKWTMC' });
      vi.mocked(PromoCodeService.quote).mockResolvedValue(null);

      expect({ result: await sendInvoice('i1'), written: invoiceWrites() }).toEqual({
        result: {
          ok: false,
          message:
            'Promo code TWKWTMC is not on the Promo codes list, or is switched off. Remove it or switch it on, then send.',
        },
        written: 0,
      });
    });

    // An invoice is from the business and names the owner as the person to contact.
    it('refuses to send until the owner’s name is in Site settings', async () => {
      vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({ ...SETTINGS, ownerName: '' });

      expect({ result: await sendInvoice('i1'), written: invoiceWrites() }).toEqual({
        result: {
          ok: false,
          message: 'Add your name in Site settings first: a document names you as the person to contact.',
        },
        written: 0,
      });
    });

    it('refuses to send an invoice that comes to nothing', async () => {
      invoiceIs({ ...DRAFT, lineItems: [{ description: 'To be agreed', amount: 0 }] });

      expect({ result: await sendInvoice('i1'), written: invoiceWrites() }).toEqual({
        result: { ok: false, message: 'Give the line items a cost first: INV-1001 comes to nothing.' },
        written: 0,
      });
    });

    it.each([
      ['sent', SENT],
      ['paid', PAID],
      ['cancelled', CANCELLED],
    ])('refuses to send an invoice that is already %s, and emails nobody', async (_, invoice) => {
      invoiceIs(invoice);

      expect({
        result: await sendInvoice('i1'),
        written: invoiceWrites(),
        emails: vi.mocked(EmailService.sendInvoice).mock.calls.length,
      }).toEqual({
        result: { ok: false, message: 'Only a draft is sent. INV-1001 is no longer one.' },
        written: 0,
        emails: 0,
      });
    });

    it('says so when the invoice no longer exists', async () => {
      invoiceIs(null);

      expect(await sendInvoice('i1')).toEqual({
        ok: false,
        message: 'That invoice no longer exists.',
      });
    });

    // The write comes first, so a client is never emailed a link to a page that does not exist. If the email
    // then fails the invoice is sent all the same, and Send again delivers it.
    it('says the invoice is sent but not delivered when the email fails, and logs why', async () => {
      vi.mocked(EmailService.sendInvoice).mockRejectedValue(new Error('Resend: down'));

      const result = await sendInvoice('i1');

      expect({ result, written: invoiceWrites(), logged: vi.mocked(logger.error).mock.calls[0]?.[0] }).toEqual({
        result: {
          ok: false,
          message:
            'INV-1001 is sent and its page is live, but the email to casey@example.com failed. Press Send again to deliver it.',
        },
        written: 1,
        logged: 'A document was sent, but its email failed',
      });
    });
  });

  describe('sendInvoiceAgain', () => {
    beforeEach(() => {
      invoiceIs(SENT);
    });

    // Send again re-delivers a sent document unchanged, and does not move the date sent.
    it('emails the invoice as it stands and writes nothing', async () => {
      const result = await sendInvoiceAgain('i1');

      expect({
        result,
        written: invoiceWrites(),
        email: vi.mocked(EmailService.sendInvoice).mock.calls[0],
      }).toEqual({
        result: { ok: true, message: 'INV-1001 was sent again to casey@example.com.' },
        written: 0,
        email: [
          expect.objectContaining({ number: 'INV-1001', dateSent: NOW, dateDue: '2026-11-29T12:00:00.000Z' }),
          { to: 'casey@example.com', url: `https://www.example.com/invoice/${INVOICE_TOKEN}` },
        ],
      });
    });

    // The one thing about a sent document the owner may correct: where it goes.
    it('sends to a corrected address, and keeps it on the invoice', async () => {
      const result = await sendInvoiceAgain('i1', 'casey@example.org');

      expect({
        result,
        written: vi.mocked(InvoicesRepository.update).mock.calls[0],
        to: vi.mocked(EmailService.sendInvoice).mock.calls[0]?.[1].to,
      }).toEqual({
        result: { ok: true, message: 'INV-1001 was sent again to casey@example.org.' },
        written: ['i1', { clientEmail: 'casey@example.org' }],
        to: 'casey@example.org',
      });
    });

    it('writes nothing when the address given is the one it has', async () => {
      await sendInvoiceAgain('i1', 'casey@example.com');

      expect(invoiceWrites()).toBe(0);
    });

    it.each([
      ['a draft', DRAFT],
      ['a paid invoice', PAID],
      ['a cancelled invoice', CANCELLED],
    ])('refuses for %s, and emails nobody', async (_, invoice) => {
      invoiceIs(invoice);

      expect({
        result: await sendInvoiceAgain('i1'),
        emails: vi.mocked(EmailService.sendInvoice).mock.calls.length,
      }).toEqual({
        result: { ok: false, message: 'Only a sent, unpaid invoice is sent again.' },
        emails: 0,
      });
    });

    it('says so when the email fails', async () => {
      vi.mocked(EmailService.sendInvoice).mockRejectedValue(new Error('Resend: down'));

      expect(await sendInvoiceAgain('i1')).toEqual({
        ok: false,
        message: 'The email to casey@example.com failed. INV-1001 is unchanged: try again.',
      });
    });
  });

  describe('cancelInvoice', () => {
    beforeEach(() => {
      invoiceIs(SENT);
    });

    it('marks a sent invoice cancelled', async () => {
      const result = await cancelInvoice('i1');

      expect({ result, written: vi.mocked(InvoicesRepository.update).mock.calls[0] }).toEqual({
        result: {
          ok: true,
          message: 'INV-1001 is cancelled. Its page says so, and nothing can be paid on it.',
        },
        written: ['i1', { status: 'cancelled' }],
      });
    });

    // An open card form could still take money for an invoice that has been withdrawn.
    it('shuts the card form before cancelling', async () => {
      await cancelInvoice('i1');

      expect(InvoicePaymentService.closeCheckout).toHaveBeenCalledWith(SENT);
    });

    it('refuses while Stripe has the invoice’s money or is settling it, and changes nothing', async () => {
      vi.mocked(InvoicePaymentService.closeCheckout).mockResolvedValue('collected');

      expect({ result: await cancelInvoice('i1'), written: invoiceWrites() }).toEqual({
        result: {
          ok: false,
          message: 'Stripe has collected INV-1001, or is settling it. Reload in a moment: it will show as paid.',
        },
        written: 0,
      });
    });

    it('refuses to cancel a paid invoice', async () => {
      invoiceIs(PAID);

      expect({ result: await cancelInvoice('i1'), written: invoiceWrites() }).toEqual({
        result: { ok: false, message: 'A paid invoice cannot be cancelled.' },
        written: 0,
      });
    });

    it.each([
      ['a draft, which is deleted instead', DRAFT],
      ['an invoice that is already cancelled', CANCELLED],
    ])('refuses to cancel %s', async (_, invoice) => {
      invoiceIs(invoice);

      expect({ result: await cancelInvoice('i1'), written: invoiceWrites() }).toEqual({
        result: { ok: false, message: 'Only a sent invoice is cancelled. A draft is deleted.' },
        written: 0,
      });
    });
  });

  describe('duplicateInvoice', () => {
    beforeEach(() => {
      invoiceIs({ ...CANCELLED, promoCode: 'TWKWTMC', promo: { code: 'TWKWTMC', percent: 20 }, estimate: 'e1' });
    });

    // A sent document is corrected this way and no other: cancelled, then sent again as a new one.
    it('makes a new draft with the same client, lines and placed code, and nothing sending stamped', async () => {
      await duplicateInvoice('i1');

      expect(InvoicesRepository.create).toHaveBeenCalledWith({
        status: 'draft',
        clientName: 'Casey Client',
        clientEmail: 'casey@example.com',
        lineItems: [
          { description: 'Launch Site, deposit', amount: 1200, timeSpent: 6.5 },
          { description: 'Online booking', amount: 375.5, timeSpent: null },
        ],
        promoCode: 'TWKWTMC',
        estimate: 'e1',
      });
    });

    it('names the new draft, which has a number of its own, and where to open it', async () => {
      expect(await duplicateInvoice('i1')).toEqual({
        ok: true,
        message: 'INV-1002 is a new draft with the lines of INV-1001.',
        open: { collection: 'invoices', id: 'i2' },
      });
    });

    it('carries the estimate over when the read populated it', async () => {
      invoiceIs({ ...CANCELLED, estimate: ESTIMATE_SENT });

      await duplicateInvoice('i1');

      expect(vi.mocked(InvoicesRepository.create).mock.calls[0]?.[0].estimate).toBe('e1');
    });

    it('carries over no code and no estimate for an invoice that had neither', async () => {
      invoiceIs(CANCELLED);

      await duplicateInvoice('i1');

      expect(Object.keys(vi.mocked(InvoicesRepository.create).mock.calls[0]?.[0] ?? {})).toEqual([
        'status',
        'clientName',
        'clientEmail',
        'lineItems',
      ]);
    });

    it.each([
      ['a draft', DRAFT],
      ['a sent invoice', SENT],
      ['a paid invoice', PAID],
    ])('refuses for %s', async (_, invoice) => {
      invoiceIs(invoice);

      expect({
        result: await duplicateInvoice('i1'),
        created: vi.mocked(InvoicesRepository.create).mock.calls.length,
      }).toEqual({ result: { ok: false, message: 'Only a cancelled invoice is duplicated.' }, created: 0 });
    });
  });

  describe('recordPayment', () => {
    const CHECK = { method: 'check', day: '2026-11-21' } as const;

    beforeEach(() => {
      invoiceIs(SENT);
    });

    // The second of the two writes that turn an invoice paid.
    it('marks the invoice paid, by the method and on the day the owner gives, for what was owed', async () => {
      await recordPayment('i1', CHECK);

      expect(InvoicesRepository.update).toHaveBeenCalledWith('i1', {
        status: 'paid',
        payment: { method: 'check', paidAt: '2026-11-21T12:00:00.000Z', amount: 1575.5 },
      });
    });

    it('records what was owed after the promo code the invoice took', async () => {
      invoiceIs({ ...SENT, promo: { code: 'TWKWTMC', percent: 20 } });

      await recordPayment('i1', CHECK);

      expect(vi.mocked(InvoicesRepository.update).mock.calls[0]?.[1].payment?.amount).toBe(1260.4);
    });

    // The client is sent a receipt whether Stripe collected or the owner recorded. The owner is told nothing.
    it('sends the client their receipt', async () => {
      await recordPayment('i1', CHECK);

      expect(vi.mocked(EmailService.sendInvoiceReceipt).mock.calls[0]).toEqual([
        expect.objectContaining({
          number: 'INV-1001',
          status: 'paid',
          payment: { method: 'check', paidAt: '2026-11-21T12:00:00.000Z', amount: 1575.5 },
        }),
        { to: 'casey@example.com', url: `https://www.example.com/invoice/${INVOICE_TOKEN}` },
      ]);
    });

    it('tells the owner it is done', async () => {
      expect(await recordPayment('i1', CHECK)).toEqual({
        ok: true,
        message: 'INV-1001 is marked paid. A receipt went to casey@example.com.',
      });
    });

    // The invoice page must stop asking for payment: an open card form is shut first.
    it('shuts the card form before recording', async () => {
      await recordPayment('i1', CHECK);

      expect(InvoicePaymentService.closeCheckout).toHaveBeenCalledWith(SENT);
    });

    // A mistake in "paid" is a client charged twice.
    it('refuses while Stripe has the invoice’s money or is settling it, and changes nothing', async () => {
      vi.mocked(InvoicePaymentService.closeCheckout).mockResolvedValue('collected');

      expect({ result: await recordPayment('i1', CHECK), written: invoiceWrites() }).toEqual({
        result: {
          ok: false,
          message: 'Stripe has collected INV-1001, or is settling it. Reload in a moment: it will show as paid.',
        },
        written: 0,
      });
    });

    it('refuses a day that has not come yet', async () => {
      expect({
        result: await recordPayment('i1', { method: 'cash', day: '2026-11-23' }),
        written: invoiceWrites(),
      }).toEqual({ result: { ok: false, message: 'The payment date cannot be in the future.' }, written: 0 });
    });

    it('takes today, as Wake Forest counts it', async () => {
      expect((await recordPayment('i1', { method: 'cash', day: '2026-11-22' })).ok).toBe(true);
    });

    it.each([
      ['a draft', DRAFT],
      ['an invoice that is already paid', PAID],
      ['a cancelled invoice', CANCELLED],
    ])('refuses for %s', async (_, invoice) => {
      invoiceIs(invoice);

      expect({ result: await recordPayment('i1', CHECK), written: invoiceWrites() }).toEqual({
        result: { ok: false, message: 'A payment is recorded on a sent, unpaid invoice only.' },
        written: 0,
      });
    });

    it('says the invoice is paid but the receipt failed when the email fails', async () => {
      vi.mocked(EmailService.sendInvoiceReceipt).mockRejectedValue(new Error('Resend: down'));

      expect(await recordPayment('i1', CHECK)).toEqual({
        ok: false,
        message: 'INV-1001 is marked paid, but the receipt to casey@example.com failed. Tell them yourself.',
      });
    });
  });

  describe('sendEstimate', () => {
    // An estimate has a date sent and no date due, and takes no promo code.
    it('marks the draft sent, stamped with the moment and the sender, and nothing about paying', async () => {
      await sendEstimate('e1');

      expect(EstimatesRepository.update).toHaveBeenCalledWith('e1', { status: 'sent', dateSent: NOW, from: SENDER });
    });

    it('emails the estimate to the client, with the link to its page', async () => {
      await sendEstimate('e1');

      expect(vi.mocked(EmailService.sendEstimate).mock.calls[0]).toEqual([
        expect.objectContaining({ number: 'EST-1003', status: 'sent', from: SENDER, total: 1575.5 }),
        { to: 'casey@example.com', url: `https://www.example.com/estimate/${ESTIMATE_TOKEN}` },
      ]);
    });

    it('tells the owner it went', async () => {
      expect(await sendEstimate('e1')).toEqual({
        ok: true,
        message: 'EST-1003 was sent to casey@example.com.',
      });
    });

    it('refuses to send until the owner’s name is in Site settings', async () => {
      vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({ ...SETTINGS, ownerName: null });

      expect({ result: await sendEstimate('e1'), written: estimateWrites() }).toEqual({
        result: {
          ok: false,
          message: 'Add your name in Site settings first: a document names you as the person to contact.',
        },
        written: 0,
      });
    });

    it('refuses to send an estimate that is no longer a draft', async () => {
      estimateIs(ESTIMATE_SENT);

      expect(await sendEstimate('e1')).toEqual({
        ok: false,
        message: 'Only a draft is sent. EST-1003 is no longer one.',
      });
    });

    it('refuses to send an estimate that comes to nothing', async () => {
      estimateIs({ ...ESTIMATE_DRAFT, lineItems: [] });

      expect(await sendEstimate('e1')).toEqual({
        ok: false,
        message: 'Give the line items a cost first: EST-1003 comes to nothing.',
      });
    });

    it('says so when the estimate no longer exists', async () => {
      estimateIs(null);

      expect(await sendEstimate('e1')).toEqual({
        ok: false,
        message: 'That estimate no longer exists.',
      });
    });

    it('says the estimate is sent but not delivered when the email fails', async () => {
      vi.mocked(EmailService.sendEstimate).mockRejectedValue(new Error('Resend: down'));

      expect(await sendEstimate('e1')).toEqual({
        ok: false,
        message:
          'EST-1003 is sent and its page is live, but the email to casey@example.com failed. Press Send again to deliver it.',
      });
    });
  });

  describe('sendEstimateAgain', () => {
    beforeEach(() => {
      estimateIs(ESTIMATE_SENT);
    });

    it('emails the estimate as it stands and writes nothing', async () => {
      const result = await sendEstimateAgain('e1');

      expect({
        result,
        written: estimateWrites(),
        to: vi.mocked(EmailService.sendEstimate).mock.calls[0]?.[1].to,
      }).toEqual({
        result: { ok: true, message: 'EST-1003 was sent again to casey@example.com.' },
        written: 0,
        to: 'casey@example.com',
      });
    });

    it('sends to a corrected address, and keeps it on the estimate', async () => {
      await sendEstimateAgain('e1', 'casey@example.org');

      expect({
        written: vi.mocked(EstimatesRepository.update).mock.calls[0],
        to: vi.mocked(EmailService.sendEstimate).mock.calls[0]?.[1].to,
      }).toEqual({ written: ['e1', { clientEmail: 'casey@example.org' }], to: 'casey@example.org' });
    });

    it('says so when the email fails', async () => {
      vi.mocked(EmailService.sendEstimate).mockRejectedValue(new Error('Resend: down'));

      expect(await sendEstimateAgain('e1')).toEqual({
        ok: false,
        message: 'The email to casey@example.com failed. EST-1003 is unchanged: try again.',
      });
    });

    it.each([
      ['a draft', ESTIMATE_DRAFT],
      ['a cancelled estimate', ESTIMATE_CANCELLED],
    ])('refuses for %s', async (_, estimate) => {
      estimateIs(estimate);

      expect(await sendEstimateAgain('e1')).toEqual({
        ok: false,
        message: 'Only a sent estimate is sent again.',
      });
    });
  });

  describe('cancelEstimate', () => {
    it('marks a sent estimate cancelled', async () => {
      estimateIs(ESTIMATE_SENT);

      const result = await cancelEstimate('e1');

      expect({ result, written: vi.mocked(EstimatesRepository.update).mock.calls[0] }).toEqual({
        result: { ok: true, message: 'EST-1003 is cancelled. Its page says so.' },
        written: ['e1', { status: 'cancelled' }],
      });
    });

    it.each([
      ['a draft, which is deleted instead', ESTIMATE_DRAFT],
      ['an estimate that is already cancelled', ESTIMATE_CANCELLED],
    ])('refuses to cancel %s', async (_, estimate) => {
      estimateIs(estimate);

      expect({ result: await cancelEstimate('e1'), written: estimateWrites() }).toEqual({
        result: { ok: false, message: 'Only a sent estimate is cancelled. A draft is deleted.' },
        written: 0,
      });
    });
  });

  describe('duplicateEstimate', () => {
    it('makes a new draft with the same client and lines', async () => {
      estimateIs(ESTIMATE_CANCELLED);

      const result = await duplicateEstimate('e1');

      expect({ result, created: vi.mocked(EstimatesRepository.create).mock.calls[0]?.[0] }).toEqual({
        result: {
          ok: true,
          message: 'EST-1004 is a new draft with the lines of EST-1003.',
          open: { collection: 'estimates', id: 'e2' },
        },
        created: {
          status: 'draft',
          clientName: 'Casey Client',
          clientEmail: 'casey@example.com',
          lineItems: [
            { description: 'Launch Site, deposit', amount: 1200, timeSpent: 6.5 },
            { description: 'Online booking', amount: 375.5, timeSpent: null },
          ],
        },
      });
    });

    it('refuses for an estimate that was not cancelled', async () => {
      estimateIs(ESTIMATE_SENT);

      expect(await duplicateEstimate('e1')).toEqual({
        ok: false,
        message: 'Only a cancelled estimate is duplicated.',
      });
    });
  });

  describe('invoiceFromEstimate', () => {
    beforeEach(() => {
      estimateIs(ESTIMATE_SENT);
    });

    // An invoice made from an estimate copies its lines (time spent included), the client name and the email,
    // has a number of its own and names the estimate it came from.
    it('makes a draft invoice with the estimate’s client and lines, naming the estimate', async () => {
      await invoiceFromEstimate('e1');

      expect(InvoicesRepository.create).toHaveBeenCalledWith({
        status: 'draft',
        clientName: 'Casey Client',
        clientEmail: 'casey@example.com',
        lineItems: [
          { description: 'Launch Site, deposit', amount: 1200, timeSpent: 6.5 },
          { description: 'Online booking', amount: 375.5, timeSpent: null },
        ],
        estimate: 'e1',
      });
    });

    it('names the new draft and where to open it', async () => {
      expect(await invoiceFromEstimate('e1')).toEqual({
        ok: true,
        message: 'INV-1002 is a new draft made from EST-1003. Edit its lines, then send it.',
        open: { collection: 'invoices', id: 'i2' },
      });
    });

    // The estimate stays as it was sent, and any number of invoices can be made from it.
    it('leaves the estimate as it was', async () => {
      await invoiceFromEstimate('e1');

      expect(estimateWrites()).toBe(0);
    });

    it.each([
      ['a draft the client has not seen', ESTIMATE_DRAFT],
      ['a cancelled estimate', ESTIMATE_CANCELLED],
    ])('refuses for %s', async (_, estimate) => {
      estimateIs(estimate);

      expect({
        result: await invoiceFromEstimate('e1'),
        created: vi.mocked(InvoicesRepository.create).mock.calls.length,
      }).toEqual({
        result: { ok: false, message: 'An invoice is made from a sent estimate only.' },
        created: 0,
      });
    });
  });
});
