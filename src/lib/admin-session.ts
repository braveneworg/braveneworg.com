import 'server-only';

import { headers } from 'next/headers';

import { getPayloadClient } from '@/lib/repositories/payload-client';

/**
 * Whether the request comes from a browser signed in to the admin. Payload
 * reads its own cookie and applies its own CSRF rule; nothing here parses a
 * token. Fails closed: whoever cannot be shown to be an admin is a visitor.
 * The owner's invoicing actions and the preview of a draft both ask it.
 */
export const isAdminSession = async (): Promise<boolean> => {
  try {
    const { user } = await (await getPayloadClient()).auth({ headers: await headers() });

    return Boolean(user);
  } catch {
    return false;
  }
};
