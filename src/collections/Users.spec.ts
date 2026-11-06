import { authenticated } from '@/lib/access/authenticated';

import { Users } from './Users';

describe('Users collection', () => {
  it('is the auth collection the admin logs in with', () => {
    expect(Users.auth).toBe(true);
  });

  it('is titled by email in the admin', () => {
    expect(Users.admin?.useAsTitle).toBe('email');
  });

  it('is visible and editable only by logged-in admin users', () => {
    expect(Users.access).toEqual({
      read: authenticated,
      create: authenticated,
      update: authenticated,
      delete: authenticated,
    });
  });
});
