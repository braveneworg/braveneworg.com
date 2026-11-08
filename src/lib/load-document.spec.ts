import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { loadDocument } from './load-document';

const HOME = { id: 'p1', slug: 'home', title: 'Home' };

const reader = { findBySlug: vi.fn() };

describe('loadDocument', () => {
  it('returns the published document outside draft mode', async () => {
    reader.findBySlug.mockResolvedValue(HOME);

    expect({ doc: await loadDocument(reader, 'home'), call: reader.findBySlug.mock.calls[0] }).toEqual({
      doc: HOME,
      call: ['home', { draft: false }],
    });
  });

  it('asks for the draft in draft mode', async () => {
    vi.mocked(draftMode).mockResolvedValueOnce({ isEnabled: true, enable: vi.fn(), disable: vi.fn() });
    reader.findBySlug.mockResolvedValue(HOME);

    await loadDocument(reader, 'home');

    expect(reader.findBySlug).toHaveBeenCalledWith('home', { draft: true });
  });

  it('is a 404 when the document does not exist', async () => {
    reader.findBySlug.mockResolvedValue(null);
    vi.mocked(notFound).mockImplementationOnce(() => {
      throw new Error('NEXT_NOT_FOUND');
    });

    await expect(loadDocument(reader, 'missing')).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
