/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Payload } from 'payload';

import { getPayloadClient } from './payload-client';
import { QuoteRequestsRepository } from './QuoteRequestsRepository';

vi.mock('./payload-client', () => ({ getPayloadClient: vi.fn() }));

const REQUEST = {
  firstName: 'Pat',
  lastName: 'Owner',
  email: 'pat@example.com',
  message: 'A booking page for my salon.',
  status: 'new' as const,
};

describe('QuoteRequestsRepository.create', () => {
  // The collection is closed to the public; the server action is the only way in.
  it('stores the request with access overridden', async () => {
    const create = vi.fn(async ({ data }: { data: object }) => ({ id: 'q1', ...data }));
    vi.mocked(getPayloadClient).mockResolvedValue({ create } as unknown as Payload);

    await QuoteRequestsRepository.create(REQUEST);

    expect(create).toHaveBeenCalledWith({
      collection: 'quote-requests',
      data: REQUEST,
      depth: 0,
      overrideAccess: true,
    });
  });

  it('answers with the stored request', async () => {
    const create = vi.fn(async ({ data }: { data: object }) => ({ id: 'q1', ...data }));
    vi.mocked(getPayloadClient).mockResolvedValue({ create } as unknown as Payload);

    expect(await QuoteRequestsRepository.create(REQUEST)).toEqual({ id: 'q1', ...REQUEST });
  });
});
