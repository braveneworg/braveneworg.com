import { headers } from 'next/headers';

import { getPayloadClient } from '@/lib/repositories/payload-client';
import { AuditPaymentService } from '@/lib/services/AuditPaymentService';
import { RateLimiter } from '@/lib/services/RateLimiter';

import { auditPaymentState, startAuditCheckout } from './audit-checkout';

vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/services/AuditPaymentService', () => ({
  AuditPaymentService: { startCheckout: vi.fn(), state: vi.fn() },
}));
vi.mock('@/lib/services/RateLimiter', () => ({ RateLimiter: { check: vi.fn() } }));

const TOKEN = 'e'.repeat(64);
const FULL = { heading: 'Audits are full right now', message: 'Every audit slot is taken. Leave your email.' };
const RATE_LIMITED = {
  kind: 'refused',
  message: 'Too many attempts from your connection. Please try again in a few minutes, or call us.',
};
const UNAVAILABLE = { kind: 'refused', message: 'Payment is unavailable right now. Please try again, or call us.' };
const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };

// Both actions pass on the payment state the service answers, in the
// service's own words, or refuse without saying anything about the payment.
describe('audit checkout actions', () => {
  beforeEach(() => {
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);
    vi.mocked(RateLimiter.check).mockReturnValue({ allowed: true });
    vi.mocked(AuditPaymentService.startCheckout).mockResolvedValue({ kind: 'checkout', clientSecret: 'cs_secret' });
    vi.mocked(AuditPaymentService.state).mockResolvedValue({ kind: 'paid' });
  });

  describe('startAuditCheckout', () => {
    it('hands back the Checkout Session for a valid token', async () => {
      expect({
        answer: await startAuditCheckout(TOKEN),
        asked: vi.mocked(AuditPaymentService.startCheckout).mock.calls[0],
      }).toEqual({ answer: { kind: 'checkout', clientSecret: 'cs_secret' }, asked: [TOKEN] });
    });

    it.each([{ kind: 'paid' }, { kind: 'processing' }, { kind: 'unknown' }, { kind: 'full', notice: FULL }] as const)(
      'passes on the payment state $kind as the service answered it',
      async (state) => {
        vi.mocked(AuditPaymentService.startCheckout).mockResolvedValue(state);

        expect(await startAuditCheckout(TOKEN)).toEqual(state);
      }
    );

    // A string that is not a pay token belongs to no request: the same
    // answer as a token nobody holds, given before the database is asked.
    it('answers unknown for anything that is not a pay token, before touching the database', async () => {
      expect({
        answer: await startAuditCheckout('672f1a2b3c4d5e6f7a8b9c0d'),
        looked: vi.mocked(AuditPaymentService.startCheckout).mock.calls.length,
      }).toEqual({ answer: { kind: 'unknown' }, looked: 0 });
    });

    it('answers a non-string argument the same way', async () => {
      expect(await startAuditCheckout({ token: TOKEN })).toEqual({ kind: 'unknown' });
    });

    it('limits by the visitor IP, so tokens cannot be guessed at speed', async () => {
      await startAuditCheckout(TOKEN);

      expect(RateLimiter.check).toHaveBeenCalledWith('203.0.113.7');
    });

    it('asks a rate-limited visitor to wait, and looks nothing up', async () => {
      vi.mocked(RateLimiter.check).mockReturnValue({ allowed: false });

      expect({
        answer: await startAuditCheckout(TOKEN),
        looked: vi.mocked(AuditPaymentService.startCheckout).mock.calls.length,
      }).toEqual({ answer: RATE_LIMITED, looked: 0 });
    });

    it('refuses with a generic message and logs when Stripe or the database fails', async () => {
      vi.mocked(AuditPaymentService.startCheckout).mockRejectedValue(new Error('Stripe: down'));

      expect({ answer: await startAuditCheckout(TOKEN), logged: logger.error.mock.calls[0]?.[1] }).toEqual({
        answer: UNAVAILABLE,
        logged: 'Audit checkout failed',
      });
    });

    it('still refuses when Payload is down and nothing can log', async () => {
      vi.mocked(AuditPaymentService.startCheckout).mockRejectedValue(new Error('Stripe: down'));
      vi.mocked(getPayloadClient).mockRejectedValue(new Error('database unavailable'));

      expect(await startAuditCheckout(TOKEN)).toEqual(UNAVAILABLE);
    });
  });

  describe('auditPaymentState', () => {
    it('reports the payment state for a valid token', async () => {
      expect({
        answer: await auditPaymentState(TOKEN),
        asked: vi.mocked(AuditPaymentService.state).mock.calls[0],
      }).toEqual({ answer: { kind: 'paid' }, asked: [TOKEN] });
    });

    it('answers unknown for a bad token', async () => {
      expect(await auditPaymentState('nope')).toEqual({ kind: 'unknown' });
    });

    it('asks a rate-limited visitor to wait', async () => {
      vi.mocked(RateLimiter.check).mockReturnValue({ allowed: false });

      expect(await auditPaymentState(TOKEN)).toEqual(RATE_LIMITED);
    });

    it('refuses with a generic message and logs on failure', async () => {
      vi.mocked(AuditPaymentService.state).mockRejectedValue(new Error('Stripe: down'));

      expect({ answer: await auditPaymentState(TOKEN), logged: logger.error.mock.calls[0]?.[1] }).toEqual({
        answer: UNAVAILABLE,
        logged: 'Audit payment state failed',
      });
    });
  });
});
