import type { CollectionConfig } from 'payload';

import { authenticated } from '@/lib/access/authenticated';

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
  },
  auth: {
    cookies: {
      // Payload defaults to `secure: false`. Browsers still accept a secure
      // cookie from http://localhost, so `pnpm start` works locally.
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Lax',
    },
  },
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [],
};
