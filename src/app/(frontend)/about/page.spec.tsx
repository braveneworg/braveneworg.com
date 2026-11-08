import { render, screen } from '@testing-library/react';

import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { paragraphs } from '@/seed/lexical';

import AboutPage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));

describe('About page', () => {
  beforeEach(() => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p4',
      slug: 'about',
      title: 'About',
      layout: [
        { id: 'b1', blockType: 'hero', heading: 'About' },
        { id: 'b2', blockType: 'richText', content: paragraphs('10+ years building for Cisco, Centene and NCR.') },
      ],
      updatedAt: '',
      createdAt: '',
    });
  });

  it('renders the about page from the CMS', async () => {
    render(await AboutPage());

    expect(screen.getByText('10+ years building for Cisco, Centene and NCR.')).toBeInTheDocument();
  });

  it('loads the about slug', async () => {
    await AboutPage();

    expect(PagesRepository.findBySlug).toHaveBeenCalledWith('about', { draft: false });
  });

  it('holds the headshot slot until the owner supplies a photo', async () => {
    render(await AboutPage());

    expect(screen.getByText('Headshot')).toHaveTextContent('Headshot (image coming soon)');
  });

  it('is titled from the CMS page', async () => {
    expect((await generateMetadata()).title).toBe('About');
  });
});
