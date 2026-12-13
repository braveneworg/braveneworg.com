/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { logger } from '@/lib/logger';

import { emailsAfterWrite } from './emails-after-write';

vi.mock('server-only', () => ({}));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));

const FAILURE = 'Quote request stored, but the owner was not told';
const DETAILS = { quoteRequestId: 'q1' };

describe('emailsAfterWrite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('answers true and logs nothing when every email went', async () => {
    const went = await emailsAfterWrite(FAILURE, DETAILS, Promise.resolve(), Promise.resolve());

    expect({ went, logged: vi.mocked(logger.error).mock.calls }).toEqual({ went: true, logged: [] });
  });

  it('answers true when there was nothing to send', async () => {
    await expect(emailsAfterWrite(FAILURE, DETAILS)).resolves.toBe(true);
  });

  it('never throws for a failed email: it answers false and logs the error with the details', async () => {
    const went = await emailsAfterWrite(FAILURE, DETAILS, Promise.reject(new Error('Resend: down')));

    expect({ went, logged: vi.mocked(logger.error).mock.calls }).toEqual({
      went: false,
      logged: [[FAILURE, { err: new Error('Resend: down'), quoteRequestId: 'q1' }]],
    });
  });

  it('waits for every email, so one that failed does not stop the others', async () => {
    const order: string[] = [];
    const slow = new Promise<void>((resolve) => {
      setTimeout(() => {
        order.push('slow');
        resolve();
      }, 0);
    });

    await emailsAfterWrite(FAILURE, DETAILS, Promise.reject(new Error('Resend: down')), slow);

    expect(order).toEqual(['slow']);
  });

  it('logs one line for each email that failed, each with its own error', async () => {
    await emailsAfterWrite(
      FAILURE,
      DETAILS,
      Promise.reject(new Error('first')),
      Promise.resolve(),
      Promise.reject(new Error('second'))
    );

    expect(vi.mocked(logger.error).mock.calls).toEqual([
      [FAILURE, { err: new Error('first'), quoteRequestId: 'q1' }],
      [FAILURE, { err: new Error('second'), quoteRequestId: 'q1' }],
    ]);
  });
});
