/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { APIError, type CollectionBeforeOperationHook, type PayloadRequest } from 'payload';

import { issueLoginPass, LOGIN_CHALLENGE_COOKIE, TURNSTILE_TOKEN_HEADER } from '@/lib/login-challenge';
import { TurnstileService } from '@/lib/services/TurnstileService';

import { requireLoginChallenge } from './require-login-challenge';

vi.mock('@/lib/services/TurnstileService', () => ({ TurnstileService: { verifySubmission: vi.fn() } }));

type HookArgs = Parameters<CollectionBeforeOperationHook>[0];

interface Attempt {
  operation?: HookArgs['operation'];
  payloadAPI?: PayloadRequest['payloadAPI'];
  headers?: Record<string, string>;
}

const attempt = ({ operation = 'login', payloadAPI = 'REST', headers = {} }: Attempt = {}): ReturnType<
  typeof requireLoginChallenge
> => requireLoginChallenge({ operation, req: { payloadAPI, headers: new Headers(headers) } } as unknown as HookArgs);

const refusal = async (promise: ReturnType<typeof requireLoginChallenge>): Promise<unknown> => {
  try {
    await promise;
  } catch (error) {
    return error;
  }

  return null;
};

describe('requireLoginChallenge', () => {
  beforeEach(() => {
    vi.stubEnv('PAYLOAD_SECRET', 'test-secret');
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(false);
  });

  it.each(['REST', 'GraphQL'] as const)('refuses a %s login that has not passed the challenge', async (payloadAPI) => {
    const error = await refusal(attempt({ payloadAPI }));

    expect(error).toEqual(
      expect.objectContaining({ status: 403, message: 'Complete the login challenge at /login-challenge first.' })
    );
  });

  // Payload answers with an APIError's own message and status; anything else
  // becomes a 500 the admin's login form cannot explain.
  it('refuses with an error Payload shows as it is', async () => {
    expect(await refusal(attempt())).toBeInstanceOf(APIError);
  });

  it.each(['REST', 'GraphQL'] as const)('lets a %s login through with the pass', async (payloadAPI) => {
    const pass = issueLoginPass() ?? '';

    expect(await refusal(attempt({ payloadAPI, headers: { cookie: `${LOGIN_CHALLENGE_COOKIE}=${pass}` } }))).toBeNull();
  });

  it('lets a login through with a Turnstile token Cloudflare accepts', async () => {
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(true);

    expect(await refusal(attempt({ headers: { [TURNSTILE_TOKEN_HEADER]: 'token' } }))).toBeNull();
  });

  // The Local API is this server's own code (the seed, a script), not a visitor.
  it('leaves a Local API login alone', async () => {
    expect(await refusal(attempt({ payloadAPI: 'local' }))).toBeNull();
  });

  it.each(['read', 'create', 'update', 'delete', 'refresh', 'forgotPassword', 'resetPassword'] as const)(
    'leaves %s alone',
    async (operation) => {
      expect(await refusal(attempt({ operation }))).toBeNull();
    }
  );

  it('never spends a Turnstile token on anything but a login', async () => {
    await attempt({ operation: 'read', headers: { [TURNSTILE_TOKEN_HEADER]: 'token' } });

    expect(TurnstileService.verifySubmission).not.toHaveBeenCalled();
  });

  it('changes nothing about the login it lets through', async () => {
    vi.mocked(TurnstileService.verifySubmission).mockResolvedValue(true);

    expect(await attempt({ headers: { [TURNSTILE_TOKEN_HEADER]: 'token' } })).toBeUndefined();
  });
});
