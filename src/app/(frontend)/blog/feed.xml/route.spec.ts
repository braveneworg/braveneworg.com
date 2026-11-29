/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { examplePosts } from '@/components/blog/example-posts';
import { PostsRepository } from '@/lib/repositories/PostsRepository';

import { GET } from './route';

vi.mock('@/lib/repositories/PostsRepository', () => ({ PostsRepository: { list: vi.fn() } }));

describe('GET /blog/feed.xml', () => {
  beforeEach(() => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);
  });

  it('serves RSS', async () => {
    expect((await GET()).headers.get('content-type')).toBe('application/rss+xml; charset=utf-8');
  });

  it('lists the published posts', async () => {
    const body = await (await GET()).text();

    expect(body.match(/<item>/g)).toHaveLength(2);
  });

  it('answers 500 when the posts cannot be read', async () => {
    vi.mocked(PostsRepository.list).mockRejectedValueOnce(new Error('database unavailable'));

    expect((await GET()).status).toBe(500);
  });
});
