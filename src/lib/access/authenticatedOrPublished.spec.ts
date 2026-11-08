import type { AccessArgs } from 'payload';

import { authenticatedOrPublished } from './authenticatedOrPublished';

const argsFor = (user: object | null): AccessArgs => ({ req: { user } }) as unknown as AccessArgs;

describe('authenticatedOrPublished', () => {
  it('lets a logged-in admin user read drafts', () => {
    expect(authenticatedOrPublished(argsFor({ id: 'user-1' }))).toBe(true);
  });

  it('limits a visitor to published documents', () => {
    expect(authenticatedOrPublished(argsFor(null))).toEqual({ _status: { equals: 'published' } });
  });
});
