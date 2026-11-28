<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# 3. Build invoicing in the site, not on Stripe Invoicing

Date: 2026-11-22

## Status

Accepted

## Context

The owner bills project work by invoice: a deposit to schedule and the
balance at launch by default, Net 7 (business plan). Until now nothing in the
site wrote, sent or collected one. The owner asked for invoices and estimates
written in the admin, emailed in the site's own branding, and paid on a page
of the site behind Turnstile, with the site's promo codes accepted there.

Stripe sells this as a product. Stripe Invoicing numbers invoices, voids
them, hosts a page to pay on, takes cards and bank payments, records a
payment made outside Stripe, emails receipts and overdue reminders, turns a
quote into an invoice and produces a PDF. It charges a fee per paid invoice
on top of the payment's own rate. That list was written from general
knowledge of the product when this was decided, not from a fresh read of
Stripe's documentation or price list: check both before weighing a reversal.

The site already takes one kind of payment, the audit fee, through an
embedded Checkout Session and a webhook (ADR 0001), and already has the
email shell, Turnstile and the promo code ladder (ADR 0002).

## Decision

Invoices and estimates are documents in this site's admin. The site numbers
them, emails them, serves the page a client reads and pays on, and decides
what "paid" means. Stripe is used only to collect: one embedded Checkout
Session per payment, as for the audit.

Stripe Invoicing was put to the owner and declined, because it cannot do
four things the owner asked for by name:

- Invoices are written in the site's admin, not in Stripe's dashboard.
- The emails wear the same shell as every other email the site sends.
  Stripe's carry a logo and a colour and are otherwise Stripe's.
- The page a client pays on has Turnstile in front of the pay button.
- The site's promo codes work on an invoice, typed by the owner or by the
  client, with the ladder and the redemption rule of ADR 0002.

Consequences the decision accepts:

- The rules Stripe Invoicing ships are now the site's to state and to test:
  numbering, a document fixed once sent, cancelling instead of editing,
  payments recorded by hand, receipts.
- A mistake in "paid" is a client charged twice or an invoice that never
  closes. The audit holds this line by letting only the webhook write a
  payment; an invoice has a second writer, the owner recording a payment
  that arrived outside Stripe.
- No PDF. The invoice page is what a client keeps or prints.
- No reminders and no late fees: the site has no scheduled jobs, and the
  owner chose to chase an overdue invoice by hand.
- No fee per invoice beyond the payment's own rate.

## Alternatives considered

- **Stripe Invoicing, whole.** Nothing to build or maintain, and none of
  the four requirements above. Refused for those.
- **Written here, hosted by Stripe.** The admin creates a Stripe invoice
  through the API and Stripe sends and hosts it. Keeps the admin; loses the
  email shell, Turnstile and the promo rules, and adds a second record of
  every invoice to keep in step with the first.

## Reversal

Moving to Stripe Invoicing later means creating each open invoice in Stripe
from its stored lines, pointing the emailed links at Stripe's hosted pages,
and giving up whichever of the four requirements still matter then. Paid
and cancelled documents can stay where they are as the record. The invoice
and estimate numbers are the site's own and would need Stripe's numbering
set to continue after them.
