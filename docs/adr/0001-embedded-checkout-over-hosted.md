<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# 1. Take the audit fee with Stripe Embedded Checkout in a modal

Date: 2026-11-08

## Status

Accepted

## Context

Every website audit costs $250 (there are no free audits; see the README
decisions log). The audit form stored a lead and promised a video; nothing
collected the fee. The owner wants the fee taken on the site when the audit is
requested, with the payment form opening in a modal.

Stripe offers three ways to take a one-off card payment:

- **Hosted Checkout**: a redirect to a page on `checkout.stripe.com`. One
  server library, no Content Security Policy change, Stripe's own trust marks,
  the lightest PCI self-assessment.
- **Embedded Checkout**: Stripe's prebuilt form rendered in an iframe on our
  page. Two client libraries, Stripe's hosts in the CSP, a dialog of our own.
- **Payment Element**: a fully custom form. Everything Embedded needs, plus
  every style and error state is ours.

The buyer is an owner-operated service business that is new to Brave New Org, LLC
and, by the business plan's own description, wary of unfamiliar checkout forms.
The repo's other constraints: a strict nonce CSP with no third parties beyond
Turnstile, an axe gate on every route, and a Permissions-Policy that disabled
the Payment Request API.

## Decision

Embedded Checkout, rendered inside a native `<dialog>` on the thank-you step of
the audit form, and inline on the request's pay page (`/audit/pay/<token>`).
The hosted page was recommended and declined: the owner wants the payment to
stay on the site.

Consequences the decision accepts:

- `@stripe/stripe-js` and `@stripe/react-stripe-js` join the client bundle,
  loaded only when the pay button is pressed.
- The CSP allows `js.stripe.com`, `*.js.stripe.com` and `hooks.stripe.com`
  for scripts and frames and `api.stripe.com` for connections, and the
  Permissions-Policy allows `payment` for the site and `js.stripe.com`, or
  Apple Pay and Google Pay never appear.
- A `Dialog` primitive on the native element, so focus trapping, Escape and
  the inert background come from the browser and the axe gate stays green.
- The browser never records a payment. Checkout's completion callback asks a
  Server Action to read Stripe; the `checkout.session.completed` webhook is
  the only writer of the request's `payment` group.

## Alternatives considered

- **Hosted Checkout.** Smaller, more trusted by this buyer, no CSP change.
  Declined by the owner for the on-site experience.
- **Payment Element.** More control than the fee needs, and the questionnaire
  and styling cost with it.
- **Invoice after a call.** No site change; loses the moment of intent.

## Reversal

Moving to Hosted Checkout later is a contained change: `StripeService` sets
`ui_mode: 'hosted_page'` and a `success_url`, the pay button becomes a
redirect, the two client libraries, the `Dialog` use and the Stripe hosts in
the CSP go. The webhook, the `payment` group and the emails stay as they are.
