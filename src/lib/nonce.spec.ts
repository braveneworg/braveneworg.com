import { headers } from 'next/headers';

import { NONCE_HEADER } from '@/lib/security-headers';

import { getNonce } from './nonce';

describe('getNonce', () => {
  it('reads the nonce the proxy put on the request', async () => {
    vi.mocked(headers).mockResolvedValueOnce(new Headers({ [NONCE_HEADER]: 'n0nce' }));

    expect(await getNonce()).toBe('n0nce');
  });

  it('is undefined on a request the proxy did not handle', async () => {
    expect(await getNonce()).toBeUndefined();
  });
});
