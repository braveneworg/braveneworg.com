/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import type { Post } from '@/payload-types';

import { examplePosts } from './example-posts';
import { PostDetail } from './post-detail';

const POST = examplePosts[0] as Post;

describe('PostDetail', () => {
  it('names who wrote the post beneath its date', () => {
    render(<PostDetail post={POST} />);

    expect(screen.getByText('November 5, 2026').nextElementSibling).toHaveTextContent(/^by Sample Writer$/);
  });

  // The date and the name are the article's dateline: both stand before the headline.
  it('keeps the date and the name above the headline', () => {
    render(<PostDetail post={POST} />);

    expect(
      screen.getByText('by Sample Writer').compareDocumentPosition(screen.getByRole('heading', { level: 1 })) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('shows the hero image once there is one', () => {
    render(
      <PostDetail
        post={{
          ...POST,
          heroImage: {
            id: 'm1',
            alt: 'A phone in a hand',
            url: '/api/media/file/phone.png',
            width: 1600,
            height: 900,
            createdAt: '',
            updatedAt: '',
          },
        }}
      />
    );

    expect(screen.getByRole('img', { name: 'A phone in a hand' })).toBeInTheDocument();
  });

  it('leaves out the category list when a post has no categories', () => {
    render(<PostDetail post={examplePosts[1] as Post} />);

    expect(screen.queryByRole('list', { name: 'Categories' })).not.toBeInTheDocument();
  });

  it('ends with the audit CTA', () => {
    render(<PostDetail post={POST} />);

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveAttribute('href', '/audit');
  });
});
