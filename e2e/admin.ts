import { type APIRequestContext, expect } from '@playwright/test';

const required = (name: 'E2E_ADMIN_EMAIL' | 'E2E_ADMIN_PASSWORD', value: string | undefined): string => {
  if (!value) {
    throw new Error(`${name} must be set for the e2e run`);
  }

  return value;
};

/**
 * A Payload admin token for checking what the site stored. Registers the first
 * admin user when the database has none (CI starts empty); after that the
 * register call is refused and the login is what counts.
 */
export const adminToken = async (request: APIRequestContext): Promise<string> => {
  const credentials = {
    email: required('E2E_ADMIN_EMAIL', process.env.E2E_ADMIN_EMAIL),
    password: required('E2E_ADMIN_PASSWORD', process.env.E2E_ADMIN_PASSWORD),
  };

  await request.post('/api/users/first-register', { data: credentials });
  // The login sits behind the Turnstile challenge (`src/lib/login-challenge.ts`).
  // With no browser session to hold the pass, the request carries a token
  // instead; Cloudflare's test secret accepts any value.
  const login = await request.post('/api/users/login', {
    data: credentials,
    headers: { 'x-turnstile-token': 'e2e-run' },
  });
  expect(login.ok()).toBe(true);

  const { token } = (await login.json()) as { token: string };

  return token;
};
