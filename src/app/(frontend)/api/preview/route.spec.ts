/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextRequest } from 'next/server';

import { getPayloadClient } from '@/lib/repositories/payload-client';

import { GET } from './route';

vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));

const enable = vi.fn();
const auth = vi.fn();
const ADMIN = { id: 'user-1', email: 'owner@example.com', collection: 'users' };

const request = (params: Record<string, string>): NextRequest =>
  new NextRequest(`http://localhost:5120/api/preview?${new URLSearchParams(params).toString()}`);

describe('GET /api/preview', () => {
  beforeEach(() => {
    vi.stubEnv('PREVIEW_SECRET', 'the-real-preview-secret');
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: false, enable, disable: vi.fn() });
    auth.mockResolvedValue({ user: ADMIN, permissions: {} });
    vi.mocked(getPayloadClient).mockResolvedValue({ auth } as unknown as Awaited<ReturnType<typeof getPayloadClient>>);
  });

  it('turns on draft mode for the right secret', async () => {
    await GET(request({ secret: 'the-real-preview-secret', collection: 'pages', slug: 'home' }));

    expect(enable).toHaveBeenCalledOnce();
  });

  it.each([
    ['pages', 'home', '/'],
    ['pages', 'privacy', '/privacy'],
    ['case-studies', 'north-carolina-pro-services', '/work/north-carolina-pro-services'],
    ['towns', 'cary', '/web-design/cary'],
    ['posts', 'what-a-5000-website-should-include', '/blog/what-a-5000-website-should-include'],
  ])('redirects a %s preview of %s to %s', async (collection, slug, path) => {
    await GET(request({ secret: 'the-real-preview-secret', collection, slug }));

    expect(redirect).toHaveBeenCalledWith(path);
  });

  it('rejects a wrong secret with 401 and leaves draft mode off', async () => {
    const response = await GET(request({ secret: 'guess', collection: 'pages', slug: 'home' }));

    expect({ status: response?.status, enabled: enable.mock.calls.length }).toEqual({ status: 401, enabled: 0 });
  });

  it("checks the admin session from the request's own cookies", async () => {
    const withCookie = request({ secret: 'the-real-preview-secret', collection: 'pages', slug: 'home' });
    withCookie.headers.set('cookie', 'payload-token=admin-session');

    await GET(withCookie);

    expect(auth).toHaveBeenCalledWith({ headers: withCookie.headers });
  });

  // The secret travels in the preview URL, which can leak through history or
  // logs; only someone signed in to the admin may use it.
  it('rejects the right secret without an admin session with 401 and leaves draft mode off', async () => {
    auth.mockResolvedValueOnce({ user: null, permissions: {} });

    const response = await GET(request({ secret: 'the-real-preview-secret', collection: 'pages', slug: 'home' }));

    expect({ status: response?.status, enabled: enable.mock.calls.length }).toEqual({ status: 401, enabled: 0 });
  });

  it('answers 500 without detail when the session cannot be checked', async () => {
    auth.mockRejectedValueOnce(new Error('internal detail'));

    const response = await GET(request({ secret: 'the-real-preview-secret', collection: 'pages', slug: 'home' }));

    expect({ status: response?.status, body: await response?.text(), enabled: enable.mock.calls.length }).toEqual({
      status: 500,
      body: 'Preview is unavailable',
      enabled: 0,
    });
  });

  it('rejects a malformed request with 400 and leaves draft mode off', async () => {
    const response = await GET(
      request({ secret: 'the-real-preview-secret', collection: 'pages', slug: '//evil.example' })
    );

    expect({ status: response?.status, enabled: enable.mock.calls.length }).toEqual({ status: 400, enabled: 0 });
  });

  it('answers 500 without detail when draft mode cannot be turned on', async () => {
    vi.mocked(draftMode).mockRejectedValueOnce(new Error('internal detail'));

    const response = await GET(request({ secret: 'the-real-preview-secret', collection: 'pages', slug: 'home' }));

    expect({ status: response?.status, body: await response?.text() }).toEqual({
      status: 500,
      body: 'Preview is unavailable',
    });
  });
});
