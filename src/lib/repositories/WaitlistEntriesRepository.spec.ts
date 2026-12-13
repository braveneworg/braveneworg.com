/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { getPayloadClient } from './payload-client';
import { WaitlistEntriesRepository } from './WaitlistEntriesRepository';

vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const WAITING = { id: 'w1', email: 'pat@example.com', phone: '(919) 555-0100', status: 'waiting' as const };

interface Fakes {
  find: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
}

const fakePayload = (existing: object[] = []): Fakes => {
  const fakes = {
    find: vi.fn(async () => ({ docs: existing })),
    create: vi.fn(async ({ data }: { data: object }) => ({ id: 'w2', ...data })),
    update: vi.fn(async ({ data }: { data: object }) => ({ ...WAITING, ...data })),
  };
  vi.mocked(getPayloadClient).mockResolvedValue(fakes as unknown as Payload);

  return fakes;
};

describe('WaitlistEntriesRepository.upsertWaiting', () => {
  // The collection is closed to the public; the server action is the only way in.
  it('looks for a waiting entry with the same email, with access overridden', async () => {
    const { find } = fakePayload();

    await WaitlistEntriesRepository.upsertWaiting({ email: 'pat@example.com' });

    expect(find).toHaveBeenCalledWith({
      collection: 'waitlist-entries',
      where: { and: [{ email: { equals: 'pat@example.com' } }, { status: { equals: 'waiting' } }] },
      sort: 'createdAt',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
  });

  describe('a new address', () => {
    it('stores a waiting entry with the email and the phone', async () => {
      const { create } = fakePayload();

      await WaitlistEntriesRepository.upsertWaiting({ email: 'pat@example.com', phone: '(919) 555-0100' });

      expect(create).toHaveBeenCalledWith({
        collection: 'waitlist-entries',
        data: { email: 'pat@example.com', phone: '(919) 555-0100', status: 'waiting' },
        depth: 0,
        overrideAccess: true,
      });
    });

    it('returns the stored entry, not marked as a repeat', async () => {
      fakePayload();

      expect(await WaitlistEntriesRepository.upsertWaiting({ email: 'pat@example.com' })).toEqual({
        entry: { id: 'w2', email: 'pat@example.com', status: 'waiting' },
        repeat: false,
      });
    });
  });

  // Chosen default: the same email submitted again updates its Waiting entry
  // instead of adding a second, so the owner's list has one line per person.
  describe('an address that is already waiting', () => {
    it('adds no second entry', async () => {
      const { create } = fakePayload([WAITING]);

      await WaitlistEntriesRepository.upsertWaiting({ email: 'pat@example.com', phone: '(919) 555-0199' });

      expect(create).not.toHaveBeenCalled();
    });

    it('writes the new phone number onto the entry it found', async () => {
      const { update } = fakePayload([WAITING]);

      await WaitlistEntriesRepository.upsertWaiting({ email: 'pat@example.com', phone: '(919) 555-0199' });

      expect(update).toHaveBeenCalledWith({
        collection: 'waitlist-entries',
        id: 'w1',
        data: { phone: '(919) 555-0199' },
        depth: 0,
        overrideAccess: true,
      });
    });

    // A second visit that leaves the phone out is not a request to forget the number.
    it('keeps the phone number it has when none is given this time', async () => {
      const { update } = fakePayload([WAITING]);

      await WaitlistEntriesRepository.upsertWaiting({ email: 'pat@example.com' });

      expect(update.mock.calls[0]?.[0].data).toEqual({});
    });

    it('returns the updated entry, marked as a repeat', async () => {
      fakePayload([WAITING]);

      expect(
        await WaitlistEntriesRepository.upsertWaiting({ email: 'pat@example.com', phone: '(919) 555-0199' })
      ).toEqual({ entry: { ...WAITING, phone: '(919) 555-0199' }, repeat: true });
    });
  });
});
