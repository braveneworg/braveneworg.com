/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import config from '@payload-config';
import { getPayload } from 'payload';

import { getPayloadClient } from './payload-client';

vi.mock('payload', () => ({ getPayload: vi.fn(async () => ({ id: 'payload' })) }));
vi.mock('@payload-config', () => ({ default: { id: 'config' } }));

describe('getPayloadClient', () => {
  it('gets the Local API for the app config', async () => {
    await getPayloadClient();

    expect(getPayload).toHaveBeenCalledWith({ config });
  });

  it('returns the Payload instance', async () => {
    expect(await getPayloadClient()).toEqual({ id: 'payload' });
  });
});
