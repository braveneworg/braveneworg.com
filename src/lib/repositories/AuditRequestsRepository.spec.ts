/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { SLOT_HELD } from '@/lib/audit-capacity';

import { AuditRequestsRepository } from './AuditRequestsRepository';
import { getPayloadClient } from './payload-client';

vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const DATA = {
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  contactName: 'Pat Owner',
  email: 'pat@example.com',
  status: 'new' as const,
};

describe('AuditRequestsRepository.create', () => {
  // The collection is closed to the public; the server action is the only way
  // in, so it writes with access overridden.
  it('writes through the Local API with access overridden', async () => {
    const create = vi.fn(async () => ({ id: 'a1', ...DATA }));
    vi.mocked(getPayloadClient).mockResolvedValue({ create } as unknown as Payload);

    await AuditRequestsRepository.create(DATA);

    expect(create).toHaveBeenCalledWith({ collection: 'audit-requests', data: DATA, depth: 0, overrideAccess: true });
  });

  it('returns the stored request', async () => {
    const create = vi.fn(async () => ({ id: 'a1', ...DATA }));
    vi.mocked(getPayloadClient).mockResolvedValue({ create } as unknown as Payload);

    expect(await AuditRequestsRepository.create(DATA)).toMatchObject({ id: 'a1' });
  });
});

const STORED = { id: 'a1', ...DATA, payment: { payToken: 'tok'.padEnd(64, '0') } };

describe('AuditRequestsRepository.findByPayToken', () => {
  it('looks the token up in the payment group, with access overridden and no cache', async () => {
    const find = vi.fn(async () => ({ docs: [STORED] }));
    vi.mocked(getPayloadClient).mockResolvedValue({ find } as unknown as Payload);

    await AuditRequestsRepository.findByPayToken(STORED.payment.payToken);

    expect(find).toHaveBeenCalledWith({
      collection: 'audit-requests',
      where: { 'payment.payToken': { equals: STORED.payment.payToken } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
  });

  it('returns the one request for the token', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({
      find: vi.fn(async () => ({ docs: [STORED] })),
    } as unknown as Payload);

    expect(await AuditRequestsRepository.findByPayToken(STORED.payment.payToken)).toEqual(STORED);
  });

  it('returns null for an unknown token', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({ find: vi.fn(async () => ({ docs: [] })) } as unknown as Payload);

    expect(await AuditRequestsRepository.findByPayToken('nope')).toBeNull();
  });
});

describe('AuditRequestsRepository.findById', () => {
  it('reads by id with access overridden, without throwing on a missing document', async () => {
    const findByID = vi.fn(async () => STORED);
    vi.mocked(getPayloadClient).mockResolvedValue({ findByID } as unknown as Payload);

    await AuditRequestsRepository.findById('a1');

    expect(findByID).toHaveBeenCalledWith({
      collection: 'audit-requests',
      id: 'a1',
      depth: 0,
      overrideAccess: true,
      disableErrors: true,
    });
  });

  it('returns null when Payload has no such document', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({ findByID: vi.fn(async () => null) } as unknown as Payload);

    expect(await AuditRequestsRepository.findById('missing')).toBeNull();
  });
});

describe('AuditRequestsRepository.saveCheckoutSession', () => {
  it('writes the session id into the payment group and nothing else', async () => {
    const update = vi.fn(async () => STORED);
    vi.mocked(getPayloadClient).mockResolvedValue({ update } as unknown as Payload);

    await AuditRequestsRepository.saveCheckoutSession('a1', 'cs_test_1');

    expect(update).toHaveBeenCalledWith({
      collection: 'audit-requests',
      id: 'a1',
      data: { payment: { checkoutSessionId: 'cs_test_1' } },
      depth: 0,
      overrideAccess: true,
    });
  });
});

describe('AuditRequestsRepository.recordPayment', () => {
  const PAYMENT = {
    checkoutSessionId: 'cs_test_1',
    paymentIntentId: 'pi_1',
    customerId: 'cus_1',
    amount: 250,
    paidAt: '2026-11-08T12:00:00.000Z',
  };

  it('writes every payment fact Stripe confirmed', async () => {
    const update = vi.fn(async () => ({ ...STORED, payment: PAYMENT }));
    vi.mocked(getPayloadClient).mockResolvedValue({ update } as unknown as Payload);

    await AuditRequestsRepository.recordPayment('a1', PAYMENT);

    expect(update).toHaveBeenCalledWith({
      collection: 'audit-requests',
      id: 'a1',
      data: { payment: PAYMENT },
      depth: 0,
      overrideAccess: true,
    });
  });

  it('returns the updated request', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({
      update: vi.fn(async () => ({ ...STORED, payment: PAYMENT })),
    } as unknown as Payload);

    expect((await AuditRequestsRepository.recordPayment('a1', PAYMENT)).payment).toEqual(PAYMENT);
  });
});

describe('AuditRequestsRepository.countSlotsHeld', () => {
  // Never cached: a request is stored, or a fee taken, on this number.
  it('counts the requests that hold an audit slot, with access overridden', async () => {
    const count = vi.fn(async () => ({ totalDocs: 4 }));
    vi.mocked(getPayloadClient).mockResolvedValue({ count } as unknown as Payload);

    await AuditRequestsRepository.countSlotsHeld();

    expect(count).toHaveBeenCalledWith({ collection: 'audit-requests', where: SLOT_HELD, overrideAccess: true });
  });

  it('returns the count', async () => {
    vi.mocked(getPayloadClient).mockResolvedValue({
      count: vi.fn(async () => ({ totalDocs: 4 })),
    } as unknown as Payload);

    expect(await AuditRequestsRepository.countSlotsHeld()).toBe(4);
  });
});
