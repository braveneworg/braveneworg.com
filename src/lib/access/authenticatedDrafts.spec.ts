import type { AccessArgs } from 'payload';

import { authenticatedDrafts } from './authenticatedDrafts';

const argsFor = (user: object | null): AccessArgs => ({ req: { user } }) as unknown as AccessArgs;

describe('authenticatedDrafts', () => {
  // A sent invoice or estimate is withdrawn by cancelling it; its page stays and its number is never used again.
  it('limits a logged-in admin user to documents that are still drafts', () => {
    expect(authenticatedDrafts(argsFor({ id: 'user-1' }))).toEqual({ status: { equals: 'draft' } });
  });

  it('refuses a visitor', () => {
    expect(authenticatedDrafts(argsFor(null))).toBe(false);
  });
});
