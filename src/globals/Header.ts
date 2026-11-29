/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { GlobalConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { linkField } from '@/lib/fields/link';
import { revalidateGlobal } from '@/lib/hooks/revalidate';

export const Header: GlobalConfig = {
  slug: 'header',
  access: { read: anyone, update: authenticated },
  hooks: { afterChange: [revalidateGlobal(CACHE_TAGS.header)] },
  fields: [{ name: 'navItems', type: 'array', maxRows: 6, fields: [linkField()] }, linkField({ name: 'cta' })],
};
