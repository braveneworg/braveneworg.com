import { EstimatesRepository } from '@/lib/repositories/EstimatesRepository';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import type { Estimate, Invoice, SiteSetting } from '@/payload-types';

import { DocumentPageService } from './DocumentPageService';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/repositories/InvoicesRepository', () => ({ InvoicesRepository: { findByToken: vi.fn() } }));
vi.mock('@/lib/repositories/EstimatesRepository', () => ({ EstimatesRepository: { findByToken: vi.fn() } }));
vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { siteSettings: vi.fn() } }));
vi.mock('@/lib/services/InvoicePaymentService', () => ({ InvoicePaymentService: { standing: vi.fn() } }));
vi.mock('@/lib/services/PromoCodeService', () => ({ PromoCodeService: { quote: vi.fn() } }));

const NOW = '2026-11-25T15:00:00.000Z';
const TOKEN = 'a'.repeat(64);
const SENDER = {
  businessName: 'Brave New Org, LLC',
  ownerName: 'Pat Owner',
  phone: '(919) 555-0100',
  email: 'web@example.com',
};
const SETTINGS = { id: 's1', ...SENDER, description: '', locality: 'Wake Forest', region: 'NC' } as SiteSetting;
const DRAFT: Invoice = {
  id: 'i1',
  number: 'INV-1001',
  token: TOKEN,
  clientName: 'Casey Client',
  clientEmail: 'casey@example.com',
  lineItems: [{ id: 'l1', description: 'Launch Site, deposit', amount: 1200, timeSpent: 6.5 }],
  status: 'draft',
  updatedAt: '',
  createdAt: '',
};
const SENT: Invoice = {
  ...DRAFT,
  status: 'sent',
  dateSent: '2026-11-22T20:00:00.000Z',
  dateDue: '2026-11-29T12:00:00.000Z',
  from: { ...SENDER, ownerName: 'Pat Owner, as sent' },
};
const ESTIMATE_DRAFT: Estimate = {
  id: 'e1',
  number: 'EST-1003',
  token: TOKEN,
  clientName: 'Casey Client',
  clientEmail: 'casey@example.com',
  lineItems: [{ id: 'l1', description: 'Launch Site', amount: 2400, timeSpent: 12 }],
  status: 'draft',
  updatedAt: '',
  createdAt: '',
};
const ESTIMATE_SENT: Estimate = {
  ...ESTIMATE_DRAFT,
  status: 'sent',
  dateSent: '2026-11-20T18:00:00.000Z',
  from: SENDER,
};

const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };
const VISITOR = { preview: false };
const ADMIN = { preview: true };

describe('DocumentPageService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue(SETTINGS);
    vi.mocked(InvoicesRepository.findByToken).mockResolvedValue(SENT);
    vi.mocked(EstimatesRepository.findByToken).mockResolvedValue(ESTIMATE_SENT);
    vi.mocked(InvoicePaymentService.standing).mockResolvedValue('unpaid');
    vi.mocked(PromoCodeService.quote).mockResolvedValue({ code: 'TWKWTMC', percent: 20, amount: 960 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('invoice', () => {
    it('answers nothing for a token no invoice carries', async () => {
      vi.mocked(InvoicesRepository.findByToken).mockResolvedValue(null);

      expect(await DocumentPageService.invoice(TOKEN, VISITOR)).toBeNull();
    });

    it('shows a sent invoice as it was sent, and where its payment stands', async () => {
      expect(await DocumentPageService.invoice(TOKEN, VISITOR)).toMatchObject({
        standing: 'unpaid',
        invoice: {
          number: 'INV-1001',
          status: 'sent',
          from: { ownerName: 'Pat Owner, as sent' },
          total: 1200,
          amountOwed: 1200,
          dateDue: '2026-11-29T12:00:00.000Z',
        },
      });
    });

    it.each(['paid', 'processing'] as const)('says %s when the payment service does', async (standing) => {
      vi.mocked(InvoicePaymentService.standing).mockResolvedValue(standing);

      expect((await DocumentPageService.invoice(TOKEN, VISITOR))?.standing).toBe(standing);
    });

    // Its page stays and says so. Stripe is not asked about an invoice nothing can be paid on.
    it('says a cancelled invoice is cancelled, without asking about its payment', async () => {
      vi.mocked(InvoicesRepository.findByToken).mockResolvedValue({ ...SENT, status: 'cancelled' });

      expect({
        standing: (await DocumentPageService.invoice(TOKEN, VISITOR))?.standing,
        asked: vi.mocked(InvoicePaymentService.standing).mock.calls.length,
      }).toEqual({ standing: 'cancelled', asked: 0 });
    });

    // The page still has to open when Stripe cannot be reached: the pay step meets the failure itself.
    it('shows the invoice as unpaid, and logs, when its payment cannot be read', async () => {
      vi.mocked(InvoicePaymentService.standing).mockRejectedValue(new Error('Stripe: down'));

      expect({
        standing: (await DocumentPageService.invoice(TOKEN, VISITOR))?.standing,
        logged: logger.error.mock.calls[0]?.[1],
      }).toEqual({ standing: 'unpaid', logged: 'An invoice’s payment could not be read for its page' });
    });

    // A draft has no public page.
    it('answers nothing for a draft to a visitor, as if the token did not exist', async () => {
      vi.mocked(InvoicesRepository.findByToken).mockResolvedValue(DRAFT);

      expect(await DocumentPageService.invoice(TOKEN, VISITOR)).toBeNull();
    });

    describe('previewed by a signed-in admin', () => {
      beforeEach(() => {
        vi.mocked(InvoicesRepository.findByToken).mockResolvedValue(DRAFT);
      });

      // The preview is drawn from the stamp sending would write now, so it is the document the client will get.
      it('shows a draft as it would be sent now: from Site settings, sent today, due in seven days', async () => {
        expect(await DocumentPageService.invoice(TOKEN, ADMIN)).toMatchObject({
          standing: 'draft',
          invoice: {
            status: 'draft',
            from: SENDER,
            dateSent: NOW,
            dateDue: '2026-12-02T12:00:00.000Z',
            total: 1200,
            amountOwed: 1200,
          },
        });
      });

      it('shows the promo code the owner placed, at what it is worth now', async () => {
        vi.mocked(InvoicesRepository.findByToken).mockResolvedValue({ ...DRAFT, promoCode: 'TWKWTMC' });

        expect((await DocumentPageService.invoice(TOKEN, ADMIN))?.invoice).toMatchObject({
          promo: { code: 'TWKWTMC', percent: 20 },
          amountOwed: 960,
        });
      });

      // Sending would refuse it; the preview shows the invoice without a discount it would not get.
      it('shows no discount for a placed code the promo codes refuse', async () => {
        vi.mocked(InvoicesRepository.findByToken).mockResolvedValue({ ...DRAFT, promoCode: 'TWKWTMC' });
        vi.mocked(PromoCodeService.quote).mockResolvedValue(null);

        expect((await DocumentPageService.invoice(TOKEN, ADMIN))?.invoice).not.toHaveProperty('promo');
      });

      it('never asks Stripe about a draft', async () => {
        await DocumentPageService.invoice(TOKEN, ADMIN);

        expect(vi.mocked(InvoicePaymentService.standing).mock.calls.length).toBe(0);
      });

      it('shows a sent invoice exactly as a visitor sees it', async () => {
        vi.mocked(InvoicesRepository.findByToken).mockResolvedValue(SENT);

        expect(await DocumentPageService.invoice(TOKEN, ADMIN)).toEqual(
          await DocumentPageService.invoice(TOKEN, VISITOR)
        );
      });
    });
  });

  describe('estimate', () => {
    it('answers nothing for a token no estimate carries', async () => {
      vi.mocked(EstimatesRepository.findByToken).mockResolvedValue(null);

      expect(await DocumentPageService.estimate(TOKEN, VISITOR)).toBeNull();
    });

    it('shows a sent estimate as it was sent', async () => {
      expect(await DocumentPageService.estimate(TOKEN, VISITOR)).toMatchObject({
        number: 'EST-1003',
        status: 'sent',
        from: SENDER,
        total: 2400,
        dateSent: '2026-11-20T18:00:00.000Z',
      });
    });

    it('shows a cancelled estimate, whose page stays and says so', async () => {
      vi.mocked(EstimatesRepository.findByToken).mockResolvedValue({ ...ESTIMATE_SENT, status: 'cancelled' });

      expect((await DocumentPageService.estimate(TOKEN, VISITOR))?.status).toBe('cancelled');
    });

    it('answers nothing for a draft to a visitor', async () => {
      vi.mocked(EstimatesRepository.findByToken).mockResolvedValue(ESTIMATE_DRAFT);

      expect(await DocumentPageService.estimate(TOKEN, VISITOR)).toBeNull();
    });

    it('shows a signed-in admin a draft as it would be sent now', async () => {
      vi.mocked(EstimatesRepository.findByToken).mockResolvedValue(ESTIMATE_DRAFT);

      expect(await DocumentPageService.estimate(TOKEN, ADMIN)).toMatchObject({
        status: 'draft',
        from: SENDER,
        dateSent: NOW,
        total: 2400,
      });
    });
  });
});
