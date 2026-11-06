import type { Payload } from 'payload';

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

    expect(create).toHaveBeenCalledWith({ collection: 'audit-requests', data: DATA, overrideAccess: true });
  });

  it('returns the stored request', async () => {
    const create = vi.fn(async () => ({ id: 'a1', ...DATA }));
    vi.mocked(getPayloadClient).mockResolvedValue({ create } as unknown as Payload);

    expect(await AuditRequestsRepository.create(DATA)).toMatchObject({ id: 'a1' });
  });
});
