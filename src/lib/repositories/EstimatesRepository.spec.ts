/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { EstimatesRepository } from './EstimatesRepository';
import { getPayloadClient } from './payload-client';

vi.mock('server-only', () => ({}));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const TOKEN = 'a'.repeat(64);
const STORED = { id: 'e1', number: 'EST-1001', token: TOKEN, status: 'sent' as const };

const payloadWith = (methods: object): void => {
  vi.mocked(getPayloadClient).mockResolvedValue(methods as unknown as Payload);
};

// The collection is closed to the public and its fields are closed to the admin once a document is sent: the
// site's services are the only way in, so every call is made past the access rules.
describe('EstimatesRepository.create', () => {
  const DATA = {
    clientName: 'Casey Client',
    clientEmail: 'casey@example.com',
    lineItems: [{ description: 'Launch Site', amount: 2400 }],
    status: 'draft' as const,
  };

  it('writes a new draft past the access rules', async () => {
    const create = vi.fn(async () => STORED);
    payloadWith({ create });

    await EstimatesRepository.create(DATA);

    expect(create).toHaveBeenCalledWith({ collection: 'estimates', data: DATA, depth: 0, overrideAccess: true });
  });

  it('returns the stored estimate, with the number it was given', async () => {
    payloadWith({ create: vi.fn(async () => STORED) });

    expect(await EstimatesRepository.create(DATA)).toMatchObject({ number: 'EST-1001' });
  });
});

describe('EstimatesRepository.findByToken', () => {
  it('looks the token up past the access rules', async () => {
    const find = vi.fn(async () => ({ docs: [STORED] }));
    payloadWith({ find });

    await EstimatesRepository.findByToken(TOKEN);

    expect(find).toHaveBeenCalledWith({
      collection: 'estimates',
      where: { token: { equals: TOKEN } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
  });

  it('returns the one estimate for the token', async () => {
    payloadWith({ find: vi.fn(async () => ({ docs: [STORED] })) });

    expect(await EstimatesRepository.findByToken(TOKEN)).toMatchObject({ id: 'e1' });
  });

  it('returns null for a token no estimate carries', async () => {
    payloadWith({ find: vi.fn(async () => ({ docs: [] })) });

    expect(await EstimatesRepository.findByToken(TOKEN)).toBeNull();
  });
});

describe('EstimatesRepository.findById', () => {
  it('reads by id past the access rules, answering null for an id that does not exist', async () => {
    const findByID = vi.fn(async () => STORED);
    payloadWith({ findByID });

    await EstimatesRepository.findById('e1');

    expect(findByID).toHaveBeenCalledWith({
      collection: 'estimates',
      id: 'e1',
      depth: 0,
      overrideAccess: true,
      disableErrors: true,
    });
  });

  it('returns the estimate', async () => {
    payloadWith({ findByID: vi.fn(async () => STORED) });

    expect(await EstimatesRepository.findById('e1')).toMatchObject({ number: 'EST-1001' });
  });
});

describe('EstimatesRepository.update', () => {
  it('writes the change past the access rules, which is how a sent estimate is ever written', async () => {
    const update = vi.fn(async () => ({ ...STORED, status: 'cancelled' }));
    payloadWith({ update });

    await EstimatesRepository.update('e1', { status: 'cancelled' });

    expect(update).toHaveBeenCalledWith({
      collection: 'estimates',
      id: 'e1',
      data: { status: 'cancelled' },
      depth: 0,
      overrideAccess: true,
    });
  });

  it('returns the estimate as it now stands', async () => {
    payloadWith({ update: vi.fn(async () => ({ ...STORED, status: 'cancelled' })) });

    expect(await EstimatesRepository.update('e1', { status: 'cancelled' })).toMatchObject({ status: 'cancelled' });
  });
});
