import { render, screen } from '@testing-library/react';

import { examplePosts } from '@/components/blog/example-posts';
import { PostsRepository } from '@/lib/repositories/PostsRepository';

import BlogPage from './page';

vi.mock('@/lib/repositories/PostsRepository', () => ({ PostsRepository: { list: vi.fn() } }));

describe('Blog page', () => {
  it('is headed Blog', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Blog');
  });

  it('links every published post, newest first', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Why your site loses customers on a phone',
      'What a $5,000 website should include',
    ]);
  });

  it('dates each post', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByText('November 5, 2026')).toHaveAttribute('datetime', '2026-11-05T15:00:00.000Z');
  });

  it('says so when there are no posts yet', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue([]);

    render(await BlogPage());

    expect(screen.getByText('No articles yet.')).toBeInTheDocument();
  });
});
