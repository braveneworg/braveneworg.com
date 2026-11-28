/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';

import { getPayloadClient } from '@/lib/repositories/payload-client';

import { isAdminSession } from './admin-session';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));

const auth = vi.fn();
const REQUEST_HEADERS = new Headers({ cookie: 'payload-token=abc' });

describe('isAdminSession', () => {
  beforeEach(() => {
    vi.mocked(headers).mockResolvedValue(REQUEST_HEADERS);
    vi.mocked(getPayloadClient).mockResolvedValue({ auth } as unknown as Awaited<ReturnType<typeof getPayloadClient>>);
    auth.mockResolvedValue({ user: { id: 'u1', email: 'owner@example.com' } });
  });

  // Payload reads its own cookie and applies its own CSRF rule; nothing here parses a token.
  it('asks Payload who the request’s own headers belong to', async () => {
    await isAdminSession();

    expect(auth).toHaveBeenCalledWith({ headers: REQUEST_HEADERS });
  });

  it('is true for a request signed in to the admin', async () => {
    expect(await isAdminSession()).toBe(true);
  });

  it('is false for a visitor', async () => {
    auth.mockResolvedValue({ user: null });

    expect(await isAdminSession()).toBe(false);
  });

  // Whoever cannot be shown to be an admin is a visitor.
  it('is false when Payload cannot answer', async () => {
    auth.mockRejectedValue(new Error('Mongo: down'));

    expect(await isAdminSession()).toBe(false);
  });
});
