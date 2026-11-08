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
