/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Stripe } from '@stripe/stripe-js';
// The `/pure` entry, never the bare package: importing `@stripe/stripe-js`
// adds Stripe's script to the page as a side effect, and a payment form's
// module is evaluated on every page of the site, not only where it renders.
// Stripe.js sets two cookies as soon as it runs, so it is asked for with the
// payment form and not before
// (`docs/lessons/react-nextjs/an-import-loaded-stripe-js-on-every-page.md`).
import { loadStripe } from '@stripe/stripe-js/pure';

const stripeLoads = new Map<string, Promise<Stripe | null>>();

/**
 * One Stripe.js load per publishable key, as Stripe asks: never inside
 * render. Called only once there is a payment form to show. The audit's
 * checkout and an invoice's share it.
 */
export const stripeFor = (publishableKey: string): Promise<Stripe | null> => {
  const existing = stripeLoads.get(publishableKey);

  if (existing) {
    return existing;
  }

  const load = loadStripe(publishableKey);
  stripeLoads.set(publishableKey, load);

  return load;
};
