import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { PagesRepository } from '@/lib/repositories/PagesRepository';

import { loadPage } from './load-page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));

const HOME = { id: 'p1', slug: 'home', title: 'Home', layout: [], updatedAt: '', createdAt: '' };

describe('loadPage', () => {
  it('returns the published page outside draft mode', async () => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue(HOME);

    expect({ page: await loadPage('home'), call: vi.mocked(PagesRepository.findBySlug).mock.calls[0] }).toEqual({
      page: HOME,
      call: ['home', { draft: false }],
    });
  });

  it('asks for the draft in draft mode', async () => {
    vi.mocked(draftMode).mockResolvedValueOnce({ isEnabled: true, enable: vi.fn(), disable: vi.fn() });
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue(HOME);

    await loadPage('home');

    expect(PagesRepository.findBySlug).toHaveBeenCalledWith('home', { draft: true });
  });

  it('is a 404 when the page does not exist', async () => {
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(notFound).mockImplementationOnce(() => {
      throw new Error('NEXT_NOT_FOUND');
    });

    await expect(loadPage('missing')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
