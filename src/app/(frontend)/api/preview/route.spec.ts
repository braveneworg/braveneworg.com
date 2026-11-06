import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextRequest } from 'next/server';

import { GET } from './route';

const enable = vi.fn();

const request = (params: Record<string, string>): NextRequest =>
  new NextRequest(`http://localhost:5120/api/preview?${new URLSearchParams(params).toString()}`);

describe('GET /api/preview', () => {
  beforeEach(() => {
    vi.stubEnv('PREVIEW_SECRET', 'the-real-preview-secret');
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: false, enable, disable: vi.fn() });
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
