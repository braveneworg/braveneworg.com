/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Post } from '@/payload-types';
import { paragraphs } from '@/seed/lexical';

// Spec fixtures for the blog components. The titles are the article ideas in
// the business plan; the body is a plainly marked sample, not article copy,
// and each has a writer of its own, so a test can tell whose name it reads.
export const examplePosts: Post[] = [
  {
    id: 'example-post-1',
    title: 'Why your site loses customers on a phone',
    slug: 'why-your-site-loses-customers-on-a-phone',
    excerpt: 'Sample excerpt.',
    content: paragraphs('Sample article body.'),
    author: 'Sample Writer',
    publishedAt: '2026-11-05T15:00:00.000Z',
    categories: [{ id: 'cat1', title: 'Mobile', slug: 'mobile', createdAt: '', updatedAt: '' }],
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'example-post-2',
    title: 'What a $5,000 website should include',
    slug: 'what-a-5000-website-should-include',
    excerpt: 'Sample excerpt.',
    content: paragraphs('Sample article body.'),
    author: 'Second Writer',
    publishedAt: '2026-10-01T15:00:00.000Z',
    createdAt: '',
    updatedAt: '',
  },
];
