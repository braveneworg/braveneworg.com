import { AuditCapacityRepository } from '@/lib/repositories/AuditCapacityRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';

import { AuditCapacityService } from './AuditCapacityService';

vi.mock('@/lib/repositories/AuditCapacityRepository', () => ({
  AuditCapacityRepository: { standing: vi.fn(), cachedStanding: vi.fn() },
}));
vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));

const logger = { error: vi.fn() };

const WORDING = { heading: 'Booked up', message: 'Leave your email.' };
const OPEN = { held: 4, limit: 5, ...WORDING };
const FULL = { held: 5, limit: 5, ...WORDING };

describe('AuditCapacityService.full', () => {
  // For rendering: every page asks, so the answer comes from the cached read.
  it('answers from the cached read, never the fresh one', async () => {
    vi.mocked(AuditCapacityRepository.cachedStanding).mockResolvedValue(OPEN);

    await AuditCapacityService.full();

    expect({
      cached: vi.mocked(AuditCapacityRepository.cachedStanding).mock.calls.length,
      fresh: vi.mocked(AuditCapacityRepository.standing).mock.calls.length,
    }).toEqual({ cached: 1, fresh: 0 });
  });

  it('is null while a slot is free', async () => {
    vi.mocked(AuditCapacityRepository.cachedStanding).mockResolvedValue(OPEN);

    expect(await AuditCapacityService.full()).toBeNull();
  });

  it('gives the owner’s heading and message once every slot is held', async () => {
    vi.mocked(AuditCapacityRepository.cachedStanding).mockResolvedValue(FULL);

    expect(await AuditCapacityService.full()).toEqual(WORDING);
  });

  // Decision: zero closes audits, with nothing held.
  it('is full at a limit of 0', async () => {
    vi.mocked(AuditCapacityRepository.cachedStanding).mockResolvedValue({ held: 0, limit: 0, ...WORDING });

    expect(await AuditCapacityService.full()).toEqual(WORDING);
  });

  // The layout asks on every page. A database that cannot count for a
  // moment must not take the whole site down with it: the page renders as
  // open, and the form's own fresh question still decides what is stored.
  describe('when the standing cannot be read', () => {
    beforeEach(() => {
      vi.mocked(AuditCapacityRepository.cachedStanding).mockRejectedValue(new Error('database unavailable'));
      vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
        ReturnType<typeof getPayloadClient>
      >);
    });

    it('renders as open rather than failing the page', async () => {
      expect(await AuditCapacityService.full()).toBeNull();
    });

    it('logs why', async () => {
      await AuditCapacityService.full();

      expect(logger.error).toHaveBeenCalledWith(
        { err: expect.any(Error) },
        'Audit capacity could not be read; rendering as open'
      );
    });

    it('still renders as open when Payload cannot log either', async () => {
      vi.mocked(getPayloadClient).mockRejectedValue(new Error('payload unavailable'));

      expect(await AuditCapacityService.full()).toBeNull();
    });
  });
});

describe('AuditCapacityService.fullNow', () => {
  // For enforcement: a request is stored, or a fee taken, on this answer.
  it('answers from the fresh read, never the cached one', async () => {
    vi.mocked(AuditCapacityRepository.standing).mockResolvedValue(OPEN);

    await AuditCapacityService.fullNow();

    expect({
      cached: vi.mocked(AuditCapacityRepository.cachedStanding).mock.calls.length,
      fresh: vi.mocked(AuditCapacityRepository.standing).mock.calls.length,
    }).toEqual({ cached: 0, fresh: 1 });
  });

  it('is null while a slot is free', async () => {
    vi.mocked(AuditCapacityRepository.standing).mockResolvedValue(OPEN);

    expect(await AuditCapacityService.fullNow()).toBeNull();
  });

  it('gives the owner’s heading and message once every slot is held', async () => {
    vi.mocked(AuditCapacityRepository.standing).mockResolvedValue(FULL);

    expect(await AuditCapacityService.fullNow()).toEqual(WORDING);
  });

  // Enforcement does not guess: without an answer nothing is stored or
  // charged, and the caller reports its own failure.
  it('lets a failed read through to its caller', async () => {
    vi.mocked(AuditCapacityRepository.standing).mockRejectedValue(new Error('database unavailable'));

    await expect(AuditCapacityService.fullNow()).rejects.toThrow('database unavailable');
  });
});
