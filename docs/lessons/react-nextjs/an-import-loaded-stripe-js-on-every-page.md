<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# An import loaded Stripe.js on every page

**Date:** 2026-11-16
**Category:** react-nextjs

## What happened

The README, the ADR for Embedded Checkout and the CI workflow all said
Stripe.js loads only when the pay button is pressed, and the privacy policy
said Stripe may set cookies "when you pay for an audit". A check of the
production build as a visitor who had refused analytics showed otherwise:
Stripe.js was requested on `/`, `/services`, `/privacy` and `/audit`, and
each visit left `__stripe_mid` and `__stripe_sid` behind. A check of every
sitemap route, written before the fix, failed on all 25:

```
+   "/: requested js.stripe.com",
+   "/services: requested js.stripe.com",
+   "/privacy: requested js.stripe.com",
+   "/blog/why-your-website-loses-customers-on-a-phone: requested js.stripe.com",
```

Every page, for every visitor, since the paid audit shipped. The payment
form (`audit-checkout.tsx`) is rendered only on `/audit` and on the pay
page, and on `/audit` only inside a modal, after a request is sent.

## Why

Two facts, neither visible in the component.

- `import { loadStripe } from '@stripe/stripe-js'` is not only an import.
  The package's main entry adds `<script src="https://js.stripe.com/…">` to
  the page a tick after it is evaluated, called or not. Stripe wants this:
  its README asks for Stripe.js on every page, for fraud signals. The entry
  without the side effect is `@stripe/stripe-js/pure`.
- A module is evaluated on pages that never render it. No route but the
  audit page and the pay page imports `audit-checkout.tsx`, and all 25
  routes ran it. The header and the sticky bar link to `/audit` on every
  page, and the router prefetches what it links to; that is the likely
  path, and it was not isolated. Changing the import alone cleared every
  route.

Stripe.js sets `__stripe_mid` and `__stripe_sid` as soon as it runs. The
unit spec mocked `@stripe/stripe-js` whole, so the side effect never ran
under test, and the e2e suite never looked at what a page requests.

## The rule

- Import `loadStripe` from `@stripe/stripe-js/pure`, and call it only where
  the payment form is shown. Types still come from `@stripe/stripe-js`
  (`import type`, which leaves nothing in the bundle).
- `e2e/stripe.spec.ts` visits every sitemap route and fails on a request to
  a Stripe host or a cookie on the site. `audit-checkout.spec.tsx` mocks
  only the `/pure` entry and checks that importing the component adds no
  Stripe script to the document.
- Before a third-party client library goes into a client component, read
  its README for "side effect" and look at the module's last lines. If
  importing it does something, assume every page does it.
- A sentence in the docs about when a third party loads ("only when the
  button is pressed") is a claim about the built site. Check it there, with
  a browser and a list of requests, before writing it down.

## Generalisation

In a bundled app, "this component is only on that page" says where it
renders, not where its module runs. Anything a module does when it is
evaluated happens wherever the bundler and the router decide to evaluate
it.
