/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Section } from '@/components/blocks/section';
import type { Pricing } from '@/payload-types';

interface AddOnsProps {
  addOns: Pricing['addOns'];
}

/** The add-ons from the pricing global, priced separately from any package. */
export const AddOns = ({ addOns }: AddOnsProps) =>
  addOns && addOns.length > 0 ? (
    <Section heading="Add-ons" intro="Priced separately, added to any package.">
      <dl className="divide-line border-line max-w-3xl divide-y border-y">
        {addOns.map(({ name, price }) => (
          <div key={name} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-4">
            <dt className="text-ink font-semibold">{name}</dt>
            <dd className="font-display text-ink font-bold">{price}</dd>
          </div>
        ))}
      </dl>
    </Section>
  ) : null;
