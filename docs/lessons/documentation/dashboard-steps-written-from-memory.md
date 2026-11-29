<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Dashboard steps written from memory sent the owner to a menu that is gone

**Date:** 2026-11-14
**Category:** documentation

## What happened

`docs/stripe-setup.md` gained an owner's checklist for Stripe. Its webhook
step read "Developers → Webhooks → Add endpoint", written from memory of the
dashboard. The owner then asked how to create the webhook, and Stripe's
current docs said otherwise: the page is the **Webhooks** tab in
**Workbench**, the button is **Create an event destination**, and the test
environment is called **sandbox mode**.

The new form also asks for a payload format and recommends **Thin**. The
site's handler reads the Checkout Session from `event.data.object`, which
only a **Snapshot** event carries. An owner following the old steps would
have met a form the doc did not describe, taken the recommended option, and
had clients pay while every request stayed Unpaid.

## Why

A vendor's dashboard is not part of this repository and changes without a
commit. Steps recalled from training are a guess about its present state,
and they read exactly like steps that were checked. The first version of the
doc flagged the menu names as unverified in the hand-off message, not in the
doc, so the doc itself carried the guess as fact.

## The rule

- Before writing click-by-click steps for a third-party dashboard (Stripe,
  Vercel, Cloudflare, Resend), read the vendor's current documentation for
  that page and quote its labels. Link the page by URL as well as by menu
  path, since a URL outlives a menu.
- Read every option the vendor's form offers against what the code consumes,
  above all the recommended default. A default the code cannot handle goes
  in the doc with the reason, next to the step where it is chosen.
- A label that could not be confirmed is named in general words (the
  webhook's page, the signing secret), not dressed in bold as if it were the
  button's text.

## Generalisation

Documentation about someone else's interface is a claim about external
state. Check it against the source that owns that state at the time of
writing, the same as any other external input.
