import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';

import { GET } from './route';

describe('GET /api/exit-preview', () => {
  it('turns draft mode off', async () => {
    const disable = vi.fn();
    vi.mocked(draftMode).mockResolvedValueOnce({ isEnabled: true, enable: vi.fn(), disable });

    await GET();

    expect(disable).toHaveBeenCalledOnce();
  });

  it('sends the visitor home', async () => {
    await GET();

    expect(redirect).toHaveBeenCalledWith('/');
  });

  it('answers 500 without detail when draft mode cannot be turned off', async () => {
    vi.mocked(draftMode).mockRejectedValueOnce(new Error('internal detail'));

    const response = await GET();

    expect({ status: response?.status, body: await response?.text() }).toEqual({
      status: 500,
      body: 'Could not leave preview',
    });
  });
});
