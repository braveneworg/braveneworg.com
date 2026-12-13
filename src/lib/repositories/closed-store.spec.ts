/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { closedStore } from './closed-store';
import { getPayloadClient } from './payload-client';

vi.mock('server-only', () => ({}));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const NEW = {
  clientName: 'Casey Client',
  clientEmail: 'casey@example.com',
  lineItems: [{ description: 'Design', amount: 300 }],
  status: 'draft' as const,
};
const STORED = { id: 'e1', ...NEW };

/** What the store hands the Local API. */
interface Args {
  overrideAccess?: boolean;
  depth?: number;
}

const WHERE = { token: { equals: 'tok' } };

const local = {
  create: vi.fn(async (_args: Args) => STORED),
  find: vi.fn(async (_args: Args) => ({ docs: [STORED] })),
  findByID: vi.fn(async (_args: Args): Promise<typeof STORED | null> => STORED),
  update: vi.fn(async (_args: Args) => STORED),
  count: vi.fn(async (_args: Args) => ({ totalDocs: 3 })),
};
const estimates = closedStore('estimates');

/** Every call the store made to the Local API, whichever operation it was. */
const calls = (): Args[] => Object.values(local).flatMap(({ mock }) => mock.calls.map(([args]) => args));

describe('closedStore', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPayloadClient).mockResolvedValue(local as unknown as Payload);
  });

  // The collections are closed to the public, the admin's field access closes
  // a sent document, and the services are the only way in.
  it('makes every call past the access rules', async () => {
    await estimates.create(NEW);
    await estimates.findById('e1');
    await estimates.findOne(WHERE);
    await estimates.update('e1', { status: 'sent' });
    await estimates.count(WHERE);

    expect(calls().map(({ overrideAccess }) => overrideAccess)).toEqual([true, true, true, true, true]);
  });

  it('creates a document and answers with what was stored', async () => {
    const stored = await estimates.create(NEW);

    expect({ stored, args: local.create.mock.calls[0] }).toEqual({
      stored: STORED,
      args: [{ collection: 'estimates', data: NEW, depth: 0, overrideAccess: true }],
    });
  });

  it('finds a document by its id, answering null and never throwing when there is none', async () => {
    local.findByID.mockResolvedValueOnce(null);

    const found = await estimates.findById('missing');

    expect({ found, args: local.findByID.mock.calls[0] }).toEqual({
      found: null,
      args: [{ collection: 'estimates', id: 'missing', depth: 0, overrideAccess: true, disableErrors: true }],
    });
  });

  it('finds the first document a query matches', async () => {
    const found = await estimates.findOne(WHERE);

    expect({ found, args: local.find.mock.calls[0] }).toEqual({
      found: STORED,
      args: [{ collection: 'estimates', where: WHERE, limit: 1, depth: 0, overrideAccess: true }],
    });
  });

  it('answers null when a query matches nothing', async () => {
    local.find.mockResolvedValueOnce({ docs: [] });

    expect(await estimates.findOne(WHERE)).toBeNull();
  });

  it('takes the first in a given order', async () => {
    await estimates.findOne(WHERE, 'createdAt');

    expect(local.find.mock.calls[0]).toEqual([
      { collection: 'estimates', where: WHERE, sort: 'createdAt', limit: 1, depth: 0, overrideAccess: true },
    ]);
  });

  it('writes a change to a stored document and answers with the result', async () => {
    const changed = await estimates.update('e1', { status: 'sent' });

    expect({ changed, args: local.update.mock.calls[0] }).toEqual({
      changed: STORED,
      args: [{ collection: 'estimates', id: 'e1', data: { status: 'sent' }, depth: 0, overrideAccess: true }],
    });
  });

  it('counts the documents a query matches', async () => {
    const held = await estimates.count(WHERE);

    expect({ held, args: local.count.mock.calls[0] }).toEqual({
      held: 3,
      args: [{ collection: 'estimates', where: WHERE, overrideAccess: true }],
    });
  });

  it('reads and writes at the depth the collection is given', async () => {
    const invoices = closedStore('invoices', { depth: 1 });

    await invoices.findById('i1');
    await invoices.findOne(WHERE);
    await invoices.update('i1', { status: 'sent' });

    expect([local.findByID, local.find, local.update].map((call) => call.mock.calls[0]?.[0].depth)).toEqual([1, 1, 1]);
  });

  it('hands a collection’s context to its reads', async () => {
    const context = { skipStanding: true };

    await closedStore('promo-codes', { context }).findOne(WHERE);

    expect(local.find.mock.calls[0]?.[0]).toMatchObject({ collection: 'promo-codes', context });
  });
});
