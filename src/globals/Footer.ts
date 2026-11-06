import type { GlobalConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { linkField } from '@/lib/fields/link';
import { revalidateGlobal } from '@/lib/hooks/revalidate';

export const Footer: GlobalConfig = {
  slug: 'footer',
  access: { read: anyone, update: authenticated },
  hooks: { afterChange: [revalidateGlobal(CACHE_TAGS.footer)] },
  fields: [
    { name: 'links', type: 'array', fields: [linkField()] },
    {
      name: 'externalLinks',
      type: 'array',
      admin: { description: 'Links to other sites. The footer is the only place they appear.' },
      fields: [linkField()],
    },
    { name: 'legal', type: 'text', admin: { description: 'Company and insurance line, after the copyright year.' } },
  ],
};
