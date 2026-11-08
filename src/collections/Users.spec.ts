import { authenticated } from '@/lib/access/authenticated';

import { Users } from './Users';

const loadUsers = async (nodeEnv: string): Promise<typeof Users> => {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', nodeEnv);

  return (await import('./Users')).Users;
};

describe('Users collection', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('is the auth collection the admin logs in with', () => {
    expect(Users.auth).toEqual(expect.objectContaining({ cookies: expect.any(Object) }));
  });

  // Payload's default is `secure: false`, which would send the admin session
  // over plain HTTP.
  it('sends the admin session cookie over HTTPS only, same-site, in production', async () => {
    expect(await loadUsers('production')).toEqual(
      expect.objectContaining({ auth: { cookies: { secure: true, sameSite: 'Lax' } } })
    );
  });

  it('lets the cookie work over plain http://localhost in development', async () => {
    expect(await loadUsers('development')).toEqual(
      expect.objectContaining({ auth: { cookies: { secure: false, sameSite: 'Lax' } } })
    );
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
