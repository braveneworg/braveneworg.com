import { render, screen, within } from '@testing-library/react';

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

  // Owner rule (2026-11-15): a heading that is a link is blue, underlined only under the pointer, and ends in an arrow.
  it('draws each title as a heading link: blue, underlined only under the pointer', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => within(heading).getByRole('link').classList)
        .map((classList) => [
          classList.contains('text-accent'),
          classList.contains('underline'),
          classList.contains('hover:underline'),
        ])
    ).toEqual(Array.from({ length: 2 }, () => [true, false, true]));
  });

  it('closes each title link with an arrow', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.querySelector('a svg.lucide-arrow-right') !== null)
    ).toEqual([true, true]);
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
