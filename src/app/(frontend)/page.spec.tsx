import { render, screen } from '@testing-library/react';

import { heroExample } from '@/components/blocks/hero.example';
import { loadPage } from '@/lib/load-page';

import Home, { generateMetadata } from './page';

vi.mock('@/lib/load-page', () => ({ loadPage: vi.fn() }));

describe('Home page', () => {
  beforeEach(() => {
    vi.mocked(loadPage).mockResolvedValue({
      id: 'p1',
      slug: 'home',
      title: 'Home',
      layout: [{ ...heroExample, id: 'b1' }],
      updatedAt: '',
      createdAt: '',
    });
  });

  it('loads the pages document with the home slug', async () => {
    render(await Home());

    expect(loadPage).toHaveBeenCalledWith('home');
  });

  it('renders its layout, led by the plan headline', async () => {
    render(await Home());

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Websites that bring Triangle service businesses more calls.'
    );
  });

  it('is the landing page, so its hero spotlights the headline and lede', async () => {
    render(await Home());

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.className).toContain('before:inset-[-50%]');
  });

  it('leads with the audit CTA', async () => {
    render(await Home());

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveAttribute('href', '/audit');
  });

  it('is titled with the business name alone', async () => {
    expect((await generateMetadata()).title).toEqual({ absolute: 'Brave New Org' });
  });
});
