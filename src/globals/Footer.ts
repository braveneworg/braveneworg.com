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
    {
      name: 'legal',
      type: 'text',
      admin: {
        description: 'The company line that opens the footer, e.g. "Brave New Org, LLC · Licensed and insured".',
      },
    },
    {
      name: 'contactNote',
      type: 'text',
      admin: {
        description: 'A few words after the large phone number, e.g. "Call or text." Leave empty unless it is true.',
      },
    },
  ],
};
