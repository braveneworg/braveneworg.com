import { headers } from 'next/headers';

import { z } from 'zod';

import { getPayloadClient } from '@/lib/repositories/payload-client';
import { RateLimiter } from '@/lib/services/RateLimiter';
import { TurnstileService } from '@/lib/services/TurnstileService';
import { TURNSTILE_TOKEN_FIELD } from '@/lib/turnstile';
import { HONEYPOT_FIELD, honeypotField, requiredText, turnstileTokenField } from '@/lib/validation/form-fields';

import { type LeadGateOptions, logLeadError, receiveSubmission } from './lead-gate';

vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/services/RateLimiter', () => ({ RateLimiter: { check: vi.fn() } }));
vi.mock('@/lib/services/TurnstileService', () => ({ TurnstileService: { verifySubmission: vi.fn() } }));

const schema = z.object({
  name: requiredText('Enter your name.', 200),
  note: requiredText('Say something.', 200),
  [HONEYPOT_FIELD]: honeypotField,
  [TURNSTILE_TOKEN_FIELD]: turnstileTokenField,
});

type Field = 'name' | 'note';

const MESSAGES = { tooMany: 'Too many.', notAPerson: 'Not a person.' };

const gate = (unverified: 'keep' | 'refuse' = 'refuse'): LeadGateOptions<Field, z.output<typeof schema>> => ({
  schema,
  fields: ['name', 'note'],
  unverified,
  messages: MESSAGES,
});

const form = (fields: Record<string, string>): FormData => {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.append(key, value));
  return data;
};

const COMPLETE = { name: 'Pat', note: 'Hello', [TURNSTILE_TOKEN_FIELD]: 'token-from-widget' };

describe('receiveSubmission', () => {
  beforeEach(() => {
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    vi.mocked(RateLimiter.check).mockReturnValue({ allowed: true });
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(true);
  });

  describe('invalid input', () => {
    it('answers with the first message per field the form shows, and nothing else', async () => {
      const outcome = await receiveSubmission(form({ name: '', note: '', unknown: 'x' }), gate());

      expect(outcome).toEqual({
        kind: 'answered',
        state: {
          success: false,
          error: 'Check the highlighted fields.',
          fieldErrors: { name: 'Enter your name.', note: 'Say something.' },
        },
      });
    });

    it('counts nothing and asks Cloudflare nothing', async () => {
      await receiveSubmission(form({ name: '' }), gate());

      expect([
        vi.mocked(RateLimiter.check).mock.calls.length,
        vi.mocked(TurnstileService.verifySubmission).mock.calls.length,
      ]).toEqual([0, 0]);
    });
  });

  describe('filled honeypot', () => {
    // A bot is told it succeeded, so it has nothing to learn from.
    it('answers like a success', async () => {
      expect(await receiveSubmission(form({ ...COMPLETE, [HONEYPOT_FIELD]: 'http://spam.example' }), gate())).toEqual({
        kind: 'answered',
        state: { success: true },
      });
    });

    it('wins over any other problem with the submission', async () => {
      expect(await receiveSubmission(form({ name: '', [HONEYPOT_FIELD]: 'spam' }), gate())).toEqual({
        kind: 'answered',
        state: { success: true },
      });
    });

    it('counts nothing', async () => {
      await receiveSubmission(form({ ...COMPLETE, [HONEYPOT_FIELD]: 'spam' }), gate());

      expect(RateLimiter.check).not.toHaveBeenCalled();
    });
  });

  describe('rate-limited', () => {
    it('answers with the form’s own message', async () => {
      vi.mocked(RateLimiter.check).mockReturnValue({ allowed: false });

      expect(await receiveSubmission(form(COMPLETE), gate())).toEqual({
        kind: 'answered',
        state: { success: false, error: 'Too many.' },
      });
    });

    it('limits by the visitor address, before asking Cloudflare', async () => {
      vi.mocked(RateLimiter.check).mockReturnValue({ allowed: false });

      await receiveSubmission(form(COMPLETE), gate());

      expect([
        vi.mocked(RateLimiter.check).mock.calls[0],
        vi.mocked(TurnstileService.verifySubmission).mock.calls.length,
      ]).toEqual([['203.0.113.7'], 0]);
    });
  });

  describe('token Cloudflare rejects', () => {
    it('answers that the sender could not be confirmed, whatever the policy', async () => {
      vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(false);

      expect([
        await receiveSubmission(form(COMPLETE), gate('keep')),
        await receiveSubmission(form(COMPLETE), gate('refuse')),
      ]).toEqual([
        { kind: 'answered', state: { success: false, error: 'Not a person.' } },
        { kind: 'answered', state: { success: false, error: 'Not a person.' } },
      ]);
    });

    it('verifies the token against the request it came in on', async () => {
      await receiveSubmission(form(COMPLETE), gate());

      const [token, requestHeaders] = vi.mocked(TurnstileService.verifySubmission).mock.calls[0] ?? [];

      expect([token, requestHeaders?.get('x-forwarded-for')]).toEqual(['token-from-widget', '203.0.113.7']);
    });
  });

  describe('no token (JavaScript off)', () => {
    const noToken = { name: 'Pat', note: 'Hello' };

    it('is accepted, unverified, where the form keeps unverified leads', async () => {
      expect(await receiveSubmission(form(noToken), gate('keep'))).toEqual({
        kind: 'accepted',
        data: { name: 'Pat', note: 'Hello' },
        verified: false,
      });
    });

    it('is refused where the form refuses unverified leads', async () => {
      expect(await receiveSubmission(form(noToken), gate('refuse'))).toEqual({
        kind: 'answered',
        state: { success: false, error: 'Not a person.' },
      });
    });

    it('never asks Cloudflare', async () => {
      await receiveSubmission(form(noToken), gate('keep'));
      await receiveSubmission(form(noToken), gate('refuse'));

      expect(TurnstileService.verifySubmission).not.toHaveBeenCalled();
    });
  });

  describe('verified', () => {
    it('is accepted with the parsed data, the token included', async () => {
      expect(await receiveSubmission(form({ ...COMPLETE, name: '  Pat  ' }), gate())).toEqual({
        kind: 'accepted',
        data: { name: 'Pat', note: 'Hello', [TURNSTILE_TOKEN_FIELD]: 'token-from-widget' },
        verified: true,
      });
    });
  });
});

describe('logLeadError', () => {
  const logger = { error: vi.fn() };

  it('logs through the Payload logger, the one sink here', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);

    await logLeadError({ err: new Error('x') }, 'Lead failed');

    expect(logger.error).toHaveBeenCalledWith({ err: expect.any(Error) }, 'Lead failed');
  });

  it('swallows a Payload that is too broken to log, so the visitor still gets an answer', async () => {
    vi.mocked(getPayloadClient).mockRejectedValue(new Error('cannot connect'));

    await expect(logLeadError({}, 'Lead failed')).resolves.toBeUndefined();
  });
});
