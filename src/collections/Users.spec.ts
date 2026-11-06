import { Users } from './Users';

describe('Users collection', () => {
  it('is the auth collection the admin logs in with', () => {
    expect(Users.auth).toBe(true);
  });

  it('is titled by email in the admin', () => {
    expect(Users.admin?.useAsTitle).toBe('email');
  });
});
