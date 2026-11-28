/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { InvoicesRepository } from './InvoicesRepository';
import { getPayloadClient } from './payload-client';

vi.mock('server-only', () => ({}));
vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const TOKEN = 'a'.repeat(64);
const STORED = { id: 'i1', number: 'INV-1001', token: TOKEN, status: 'sent' as const };

const payloadWith = (methods: object): void => {
  vi.mocked(getPayloadClient).mockResolvedValue(methods as unknown as Payload);
};

// The collection is closed to the public and its fields are closed to the admin once a document is sent: the
// site's services are the only way in, so every call is made past the access rules.
describe('InvoicesRepository.create', () => {
  const DATA = {
    clientName: 'Casey Client',
    clientEmail: 'casey@example.com',
    lineItems: [{ description: 'Launch Site', amount: 2400 }],
    status: 'draft' as const,
  };

  it('writes a new draft past the access rules', async () => {
    const create = vi.fn(async () => STORED);
    payloadWith({ create });

    await InvoicesRepository.create(DATA);

    expect(create).toHaveBeenCalledWith({ collection: 'invoices', data: DATA, depth: 1, overrideAccess: true });
  });

  it('returns the stored invoice, with the number it was given', async () => {
    payloadWith({ create: vi.fn(async () => STORED) });

    expect(await InvoicesRepository.create(DATA)).toMatchObject({ number: 'INV-1001' });
  });
});

describe('InvoicesRepository.findByToken', () => {
  // Depth 1, so the estimate the invoice was made from comes with its number.
  it('looks the token up past the access rules, with the estimate it names', async () => {
    const find = vi.fn(async () => ({ docs: [STORED] }));
    payloadWith({ find });

    await InvoicesRepository.findByToken(TOKEN);

    expect(find).toHaveBeenCalledWith({
      collection: 'invoices',
      where: { token: { equals: TOKEN } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    });
  });

  it('returns the one invoice for the token', async () => {
    payloadWith({ find: vi.fn(async () => ({ docs: [STORED] })) });

    expect(await InvoicesRepository.findByToken(TOKEN)).toMatchObject({ id: 'i1' });
  });

  it('returns null for a token no invoice carries', async () => {
    payloadWith({ find: vi.fn(async () => ({ docs: [] })) });

    expect(await InvoicesRepository.findByToken(TOKEN)).toBeNull();
  });
});

describe('InvoicesRepository.findById', () => {
  it('reads by id past the access rules, answering null for an id that does not exist', async () => {
    const findByID = vi.fn(async () => STORED);
    payloadWith({ findByID });

    await InvoicesRepository.findById('i1');

    expect(findByID).toHaveBeenCalledWith({
      collection: 'invoices',
      id: 'i1',
      depth: 1,
      overrideAccess: true,
      disableErrors: true,
    });
  });

  it('returns the invoice', async () => {
    payloadWith({ findByID: vi.fn(async () => STORED) });

    expect(await InvoicesRepository.findById('i1')).toMatchObject({ number: 'INV-1001' });
  });
});

describe('InvoicesRepository.update', () => {
  it('writes the change past the access rules, which is how a sent invoice is ever written', async () => {
    const update = vi.fn(async () => ({ ...STORED, status: 'cancelled' }));
    payloadWith({ update });

    await InvoicesRepository.update('i1', { status: 'cancelled' });

    expect(update).toHaveBeenCalledWith({
      collection: 'invoices',
      id: 'i1',
      data: { status: 'cancelled' },
      depth: 1,
      overrideAccess: true,
    });
  });

  it('returns the invoice as it now stands', async () => {
    payloadWith({ update: vi.fn(async () => ({ ...STORED, status: 'cancelled' })) });

    expect(await InvoicesRepository.update('i1', { status: 'cancelled' })).toMatchObject({ status: 'cancelled' });
  });
});
