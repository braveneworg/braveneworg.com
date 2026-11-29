/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { existsSync } from 'node:fs';
import * as path from 'node:path';

import packageJson from '../package.json' with { type: 'json' };
import { PAID_CHECKOUT_EVENTS } from '../src/lib/stripe-webhook-events';

/**
 * `pnpm run stripe:listen` stands in for the dashboard webhook during local
 * work: the Stripe CLI receives the account's sandbox events and posts them to
 * the dev server. The command names the route and the events a second time,
 * outside the code that handles them. If the route moves, or records an event
 * the command does not ask for, nothing fails: the payment is taken and the
 * request stays Unpaid on this machine. These tests hold the two together.
 */
const REPO_ROOT = path.join(import.meta.dirname, '..');

/** `next dev` listens here unless it is told otherwise. */
const DEV_SERVER = 'localhost:3000';

const WEBHOOK_PATH = '/api/stripe/webhook';
const WEBHOOK_ROUTE = path.join(REPO_ROOT, 'src', 'app', '(frontend)', ...WEBHOOK_PATH.split('/'), 'route.ts');

const command: string = packageJson.scripts['stripe:listen'];

/** The value that follows `flag` in the command, or an empty string. */
const flagValue = (flag: string): string => {
  const words = command.split(/\s+/);
  const position = words.indexOf(flag);

  return position === -1 ? '' : (words.at(position + 1) ?? '');
};

describe('the stripe:listen script', () => {
  it('runs the listener of the Stripe CLI the project installs', () => {
    expect({
      startsWith: command.startsWith('stripe listen '),
      installed: '@stripe/cli' in packageJson.devDependencies,
    }).toEqual({ startsWith: true, installed: true });
  });

  it('forwards to the webhook route on the dev server', () => {
    expect(flagValue('--forward-to')).toBe(`${DEV_SERVER}${WEBHOOK_PATH}`);
  });

  it('names a route that exists', () => {
    expect(existsSync(WEBHOOK_ROUTE)).toBe(true);
  });

  it('asks for exactly the events the webhook records', () => {
    expect(flagValue('--events').split(',').sort()).toEqual([...PAID_CHECKOUT_EVENTS].sort());
  });
});
