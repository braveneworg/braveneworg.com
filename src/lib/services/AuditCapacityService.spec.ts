import { AuditCapacityRepository } from '@/lib/repositories/AuditCapacityRepository';

import { AuditCapacityService } from './AuditCapacityService';

vi.mock('@/lib/repositories/AuditCapacityRepository', () => ({
  AuditCapacityRepository: { standing: vi.fn(), cachedStanding: vi.fn() },
}));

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
});
