import { render, screen } from '@testing-library/react';

import type { Post } from '@/payload-types';

import { examplePosts } from './example-posts';
import { PostDetail } from './post-detail';

const POST = examplePosts[0] as Post;

describe('PostDetail', () => {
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

    expect(screen.getByRole('link', { name: 'Get a free website audit' })).toHaveAttribute('href', '/audit');
  });
});
