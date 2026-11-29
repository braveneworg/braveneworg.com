/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { PostsRepository } from '@/lib/repositories/PostsRepository';
import { buildRss } from '@/lib/seo/rss';

export async function GET() {
  try {
    const posts = await PostsRepository.list();

    return new Response(buildRss(posts), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
  } catch {
    return new Response('Feed unavailable', { status: 500 });
  }
}
