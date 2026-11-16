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

  // The same band as every other inner page: the accent glow, the signal rings, and the white wedge that ends it
  // on a diagonal, clipped at the sides so the headline's spotlight never widens the page.
  it('ends the band on the angled edge, with the glow and the rings of the other heroes', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveClass(
      'band-glow',
      'band-rings',
      'band-wedge',
      'overflow-x-clip'
    );
  });

  // The soft white oval the other inner pages put behind their headline.
  it('puts the spot behind the headline', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.className).toContain('before:bg-[radial-gradient(');
  });

  // The list is the page's content: nothing hangs from the band, so it leaves no white for a phone below itself.
  it('hangs nothing from the band', async () => {
    vi.mocked(PostsRepository.list).mockResolvedValue(examplePosts);

    render(await BlogPage());

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).not.toHaveAttribute('data-hang');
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
