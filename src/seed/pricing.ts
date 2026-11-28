/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Pricing } from '@/payload-types';

// The add-ons sentence in the business plan's "Services and pricing" section.
// The six price settings are left out on purpose: they are the owner's to
// change in the admin, they start at the plan's prices (`PLAN_PRICES`), and a
// re-seed that wrote them would undo a price change and the charge with it.
export const pricingSeed: Pick<Pricing, 'addOns'> = {
  addOns: [
    { name: 'Online booking', price: '$750' },
    { name: 'Stripe payments or deposits', price: '$1,200' },
    { name: 'Light e-commerce under 50 products', price: '$2,500' },
    { name: 'Professional copywriting and photography through partners', price: 'pass-through plus 15%' },
    { name: 'Additional service-area pages', price: '$300 each' },
  ],
};
