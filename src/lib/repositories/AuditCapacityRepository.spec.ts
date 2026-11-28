/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cacheLife, cacheTag } from 'next/cache';

import type { Payload } from 'payload';

import { AuditCapacityRepository } from './AuditCapacityRepository';
import { AuditRequestsRepository } from './AuditRequestsRepository';
import { getPayloadClient } from './payload-client';

vi.mock('next/cache', () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('./AuditRequestsRepository', () => ({ AuditRequestsRepository: { countSlotsHeld: vi.fn() } }));

const SETTINGS = { id: 'g1', limit: 3, heading: 'Booked up', message: 'Leave your email.' };

const fakeGlobal = (settings: object = SETTINGS): ReturnType<typeof vi.fn> => {
  const findGlobal = vi.fn(async () => settings);
  vi.mocked(getPayloadClient).mockResolvedValue({ findGlobal } as unknown as Payload);

  return findGlobal;
};

describe.each([
  ['standing', AuditCapacityRepository.standing],
  ['cachedStanding', AuditCapacityRepository.cachedStanding],
])('AuditCapacityRepository.%s', (_name, read) => {
  beforeEach(() => {
    vi.mocked(AuditRequestsRepository.countSlotsHeld).mockResolvedValue(2);
  });

  // The global is closed to the public, so the site reads it past the access
  // rules; the screen's own count is skipped, since the slots are counted here.
  it('reads the global past the access rules, without the admin’s standing line', async () => {
    const findGlobal = fakeGlobal();

    await read();

    expect(findGlobal).toHaveBeenCalledWith({
      slug: 'audit-capacity',
      depth: 0,
      overrideAccess: true,
      context: { skipStanding: true },
    });
  });

  it('returns the slots held, the limit and the owner’s wording', async () => {
    fakeGlobal();

    expect(await read()).toEqual({ held: 2, limit: 3, heading: 'Booked up', message: 'Leave your email.' });
  });

  // A global nobody has saved yet, or one whose wording was blanked, still gives a visitor something to read.
  it('falls back to the default limit and wording for what is missing', async () => {
    fakeGlobal({ id: 'g1', heading: '', message: null });

    expect(await read()).toEqual({
      held: 2,
      limit: 5,
      heading: 'Audits are full right now',
      message: 'Every audit slot is taken. Leave your email and we’ll get in touch when one opens.',
    });
  });
});

describe('AuditCapacityRepository caching', () => {
  beforeEach(() => {
    vi.mocked(AuditRequestsRepository.countSlotsHeld).mockResolvedValue(2);
    fakeGlobal();
  });

  // Enforcement must see the latest payment and the latest limit.
  it('never caches the fresh read', async () => {
    await AuditCapacityRepository.standing();

    expect([vi.mocked(cacheTag).mock.calls, vi.mocked(cacheLife).mock.calls]).toEqual([[], []]);
  });

  // Hours, not the days the content reads use: Payload runs its change hooks
  // before the database transaction commits, so a read in that gap can cache
  // the old count again. An hour bounds how long that can last.
  it('caches the read pages use for hours, under the audit capacity tag', async () => {
    await AuditCapacityRepository.cachedStanding();

    expect([vi.mocked(cacheTag).mock.calls, vi.mocked(cacheLife).mock.calls]).toEqual([
      [['audit-capacity']],
      [['hours']],
    ]);
  });
});
