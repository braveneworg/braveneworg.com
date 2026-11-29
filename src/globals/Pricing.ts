/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { GlobalConfig } from 'payload';

import { anyone } from '@/lib/access/anyone';
import { authenticated } from '@/lib/access/authenticated';
import { CACHE_TAGS } from '@/lib/cache-tags';
import { priceField } from '@/lib/fields/price';
import { revalidateGlobal } from '@/lib/hooks/revalidate';
import { PLAN_PRICES } from '@/lib/price-tokens';

/**
 * Every price the site names, in one place. Copy holds a price token, never
 * the number, so a price changed here changes on every page, in the search
 * markup and, for the audit, in what Stripe charges.
 */
export const Pricing: GlobalConfig = {
  slug: 'pricing',
  access: { read: anyone, update: authenticated },
  hooks: { afterChange: [revalidateGlobal(CACHE_TAGS.pricing)] },
  admin: {
    description:
      'Change a price here and it changes everywhere the site names it. Copy names a price by its token, e.g. {{auditPrice}}, never by the number.',
  },
  fields: [
    priceField({
      name: 'auditPrice',
      label: 'Website audit',
      planPrice: PLAN_PRICES.auditPrice,
      description: 'What Stripe charges for an audit, and the price shown for it.',
    }),
    priceField({
      name: 'launchSitePrice',
      label: 'Launch Site, from',
      planPrice: PLAN_PRICES.launchSitePrice,
      description: 'The Launch Site package.',
    }),
    priceField({
      name: 'rebuildPrice',
      label: 'Rebuild, from',
      planPrice: PLAN_PRICES.rebuildPrice,
      description: 'The Rebuild package.',
    }),
    priceField({
      name: 'growthSitePrice',
      label: 'Growth Site, from',
      planPrice: PLAN_PRICES.growthSitePrice,
      description: 'The Growth Site package.',
    }),
    priceField({
      name: 'carePlanEssentialPrice',
      label: 'Care Plan Essential, per month',
      planPrice: PLAN_PRICES.carePlanEssentialPrice,
      description: 'The Essential tier of the Care Plan.',
    }),
    priceField({
      name: 'carePlanPlusPrice',
      label: 'Care Plan Plus, per month',
      planPrice: PLAN_PRICES.carePlanPlusPrice,
      description: 'The Plus tier of the Care Plan.',
    }),
    {
      name: 'addOns',
      type: 'array',
      labels: { singular: 'Add-on', plural: 'Add-ons' },
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'price', type: 'text', required: true, admin: { description: 'Shown exactly as written.' } },
      ],
    },
  ],
};
