import { headers } from 'next/headers';

import { getPayloadClient } from '@/lib/repositories/payload-client';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { RateLimiter } from '@/lib/services/RateLimiter';

import { auditPaymentStatus, startAuditCheckout } from './audit-checkout';

vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/services/AuditPaymentService', () => ({
  AuditPaymentService: { startCheckout: vi.fn(), status: vi.fn() },
}));
vi.mock('@/lib/services/RateLimiter', () => ({ RateLimiter: { check: vi.fn() } }));

const TOKEN = 'e'.repeat(64);
const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };

describe('audit checkout actions', () => {
  beforeEach(() => {
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);
    vi.mocked(RateLimiter.check).mockReturnValue({ allowed: true });
    vi.mocked(AuditPaymentService.startCheckout).mockResolvedValue({ kind: 'checkout', clientSecret: 'cs_secret' });
    vi.mocked(AuditPaymentService.status).mockResolvedValue('paid');
  });

  describe('startAuditCheckout', () => {
    it('hands back the Checkout Session for a valid token', async () => {
      expect(await startAuditCheckout(TOKEN)).toEqual({
        success: true,
        data: { kind: 'checkout', clientSecret: 'cs_secret' },
      });
    });

    it('refuses anything that is not a pay token before touching the database', async () => {
      expect({
        result: await startAuditCheckout('672f1a2b3c4d5e6f7a8b9c0d'),
        looked: vi.mocked(AuditPaymentService.startCheckout).mock.calls.length,
      }).toEqual({ result: { success: false, error: 'This payment link is not valid.' }, looked: 0 });
    });

    it('refuses a non-string argument the same way', async () => {
      expect(await startAuditCheckout({ token: TOKEN })).toEqual({
        success: false,
        error: 'This payment link is not valid.',
      });
    });

    it('limits by the visitor IP, so tokens cannot be guessed at speed', async () => {
      await startAuditCheckout(TOKEN);

      expect(RateLimiter.check).toHaveBeenCalledWith('203.0.113.7');
    });

    it('asks a rate-limited visitor to wait', async () => {
      vi.mocked(RateLimiter.check).mockReturnValue({ allowed: false });

      expect(await startAuditCheckout(TOKEN)).toEqual({
        success: false,
        error: 'Too many attempts from your connection. Please try again in a few minutes, or call us.',
      });
    });

    it('returns a generic error and logs when Stripe or the database fails', async () => {
      vi.mocked(AuditPaymentService.startCheckout).mockRejectedValue(new Error('Stripe: down'));

      expect({ result: await startAuditCheckout(TOKEN), logged: logger.error.mock.calls[0]?.[1] }).toEqual({
        result: { success: false, error: 'Payment is unavailable right now. Please try again, or call us.' },
        logged: 'Audit checkout failed',
      });
    });
  });

  describe('auditPaymentStatus', () => {
    it('reports the payment status for a valid token', async () => {
      expect(await auditPaymentStatus(TOKEN)).toEqual({ success: true, data: 'paid' });
    });

    it('refuses a bad token', async () => {
      expect(await auditPaymentStatus('nope')).toEqual({ success: false, error: 'This payment link is not valid.' });
    });

    it('returns a generic error and logs on failure', async () => {
      vi.mocked(AuditPaymentService.status).mockRejectedValue(new Error('Stripe: down'));

      expect({ result: await auditPaymentStatus(TOKEN), logged: logger.error.mock.calls[0]?.[1] }).toEqual({
        result: { success: false, error: 'Payment is unavailable right now. Please try again, or call us.' },
        logged: 'Audit payment status failed',
      });
    });
  });
});
