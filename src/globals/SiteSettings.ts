import type { GlobalConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { validateWebsite } from '@/lib/fields/link';
import { revalidateGlobal } from '@/lib/hooks/revalidate';

/** Business details used in the header, footer and structured data. */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  access: { read: anyone, update: authenticated },
  hooks: { afterChange: [revalidateGlobal(CACHE_TAGS.siteSettings)] },
  fields: [
    { name: 'businessName', type: 'text', required: true },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      admin: { description: 'One sentence about the business, used by search engines.' },
    },
    {
      name: 'phone',
      type: 'text',
      required: true,
      admin: { description: 'As it should be shown, e.g. (919) 555-0100.' },
    },
    { name: 'email', type: 'email', required: true },
    { name: 'locality', type: 'text', required: true, admin: { description: 'Town the business is based in.' } },
    { name: 'region', type: 'text', required: true, admin: { description: 'State, e.g. NC.' } },
    {
      name: 'mapsUrl',
      type: 'text',
      validate: validateWebsite,
      admin: { description: 'The Google Maps address of the town; every mention of it in the footer links there.' },
    },
  ],
};
