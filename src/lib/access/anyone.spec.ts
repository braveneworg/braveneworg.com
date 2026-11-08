import type { AccessArgs } from 'payload';

import { anyone } from './anyone';

describe('anyone', () => {
  it('lets a visitor with no session through', () => {
    expect(anyone({ req: { user: null } } as unknown as AccessArgs)).toBe(true);
  });
});
