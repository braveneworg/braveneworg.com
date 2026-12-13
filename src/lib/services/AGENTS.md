<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# src/lib/services/ — Payments, audit capacity, invoicing

Read with [`src/lib/AGENTS.md`](../AGENTS.md). These rules hold wherever the
feature reaches: its collections, pages, actions and components.

## The audit fee (Stripe)

- The $250 audit fee is Stripe Embedded Checkout (`stripe`,
  `@stripe/stripe-js`, `@stripe/react-stripe-js`, pinned exactly). The
  request is stored first; `startAuditCheckout` opens a session, unless
  audits are full; the webhook at `/api/stripe/webhook` is the only writer of
  the request's `payment` group, and `auditPaymentState` only reads.
- How a payment is taken through Checkout is stated once, in
  `CheckoutService`, for the audit's fee and for an invoice: where a payment
  stands (`read`), the one session a payable has open (`sessionFor`),
  shutting it (`close`) and what a completed session collected
  (`completed`). A payment service says only what is its payable's own: what
  it charges, where it remembers its session, what "paid" writes. Never call
  `StripeService` from one, and Stripe's types go no further than
  `CheckoutService`, `StripeService` and the webhook route. Both payables
  hand `sessionFor` what is owed now, so an open session that charges
  anything else is shut and replaced (owner, 2026-12-13; ADR 0002).
- What "paid" means and what a requester owes are stated once, in the pure
  module `src/lib/audit-payment.ts` (`isPaid`, `PAID`, `amountOwed`): the
  audit slot rule, the admin's Paid column, the submit action and the pay
  page read it and never `payment.paidAt` or a price of their own.
- One `PaymentState` is what `AuditPaymentService` answers, what both
  checkout actions pass on and what the modal and the pay page render; an
  action that cannot answer says `{ kind: 'refused', message }`. The pay page
  asks `AuditPaymentService.bill` and reads no request itself. The price is
  the `auditPrice` setting in the Pricing global.
- CSP and Permissions-Policy allow Stripe's hosts and `payment`
  (`src/lib/security-headers.ts`). Setup: `docs/stripe-setup.md`; why
  embedded: `docs/adr/0001-embedded-checkout-over-hosted.md`.
- Import `loadStripe` from `@stripe/stripe-js/pure`, never from the bare
  package: that import put Stripe.js, and its two cookies, on every page of
  the site. `e2e/stripe.spec.ts` holds every sitemap route to it.
  See `docs/lessons/react-nextjs/an-import-loaded-stripe-js-on-every-page.md`.

## Audit capacity

- Audits have a capacity. The rule is one pure module,
  `src/lib/audit-capacity.ts`: an audit slot is held by a Paid Audit whose
  status is New or Contacted, and audits are full when the slots held reach
  the limit on the Audit capacity global (not public, not seeded; 0 closes
  audits).
- Ask whether audits are full through `AuditCapacityService` and nowhere
  else: `full()` for rendering, cached for hours under the `audit-capacity`
  tag, which the hooks on the global and on audit requests expire only when
  the count moves; `fullNow()` before anything is stored or charged
  (`submitAuditRequest`, `startCheckout`).
- While full, no request is stored and no fee is taken; the audit page, the
  pay step and `AuditsFullIntercept` (a client island the layout renders only
  then, which opens the waitlist in place of following a link to the audit
  page) all show `AuditsFull`. The pay page never decides "full": it is
  Stripe's return URL, and `startCheckout` rules out the request's own
  payment first.
- A waitlist entry is stored, then emailed to `AUDIT_NOTIFY_EMAIL`; the
  visitor is sent nothing. A request sends no email until it is paid: no
  link to pay to the requester, no "not paid yet" to the owner, both the
  owner's decisions.
- `e2e/audits-full.spec.ts` closes audits for the whole site, so it runs in
  the `audits-full` Playwright project, after the main one; keep any spec
  that changes the limit there.

## Invoices and estimates

- Invoices and estimates (GLOSSARY.md, "Invoicing"; why here and not Stripe
  Invoicing: `docs/adr/0003-invoicing-in-the-site-over-stripe-invoicing.md`)
  are two collections closed to the public, `invoices` and `estimates`,
  built from the fields in `src/lib/fields/invoicing.ts`.
- A document is fixed once it is sent, and field access is what holds it:
  the owner's fields are `draftOnly`, and everything sending, paying and
  cancelling write is `serviceOnly`. Never loosen either to make a write go
  through; a sent document is written only past the access rules, by
  `InvoicingService` (the owner's actions) and `InvoicePaymentService` (the
  client's payment and the webhook), which state every rule once and answer
  the owner in words.
- Which of the owner's actions a status opens is the lifecycle, one pure
  table in `src/lib/document-lifecycle.ts`. `InvoicingService.perform`, the
  service's one entry, refuses from it, and `DocumentActions` draws its
  buttons from it: a new action or status is a row there first, never a
  status check in either. Each action is written once for both kinds; what
  differs between an invoice and an estimate is a `DocumentKind` in
  `invoicing-kinds.ts`. The service reads no clock: the action hands it the
  moment.
- The rules that are pure are in `src/lib/invoicing.ts` (statuses, total,
  date due, overdue, which is worked out and never stored) and
  `src/lib/business-day.ts` (days are counted in Wake Forest).
- What a client is shown is a view (`src/lib/invoice-view.ts`): the pages and
  the emails are drawn from one and from nothing else, and a view has no time
  spent, no token, no id and no address in it. Sending writes one stamp
  (`invoiceSending`) and the preview of a draft is drawn from the same stamp.
  Sending writes first and emails after, so no client is sent a link to a
  page that does not exist.
- An invoice has two writers of "paid", the webhook and the owner's recorded
  payment: both go through `InvoicePaymentService.closeCheckout` or its
  reading of Stripe first, and the webhook never writes over an invoice that
  is no longer `sent`. The webhook tells an invoice's session from an audit's
  by the id in its metadata (`SessionOwner` in `StripeService`), which
  `CheckoutService.completed` reads, and hands the payment to that payable's
  `recordPayment`.
- A number comes from a run in `document-numbers`, moved and read back in one
  step of the database (`takeNumber`); never read a counter and then write it.
  See `docs/lessons/payload/a-counter-read-then-written-gave-two-drafts-one-number.md`.
- The pages are `/invoice/[token]` and `/estimate/[token]`, in no sitemap and
  `noindex`; `DocumentPageService` answers what one shows, and a draft
  answers 404 to all but a request signed in to the admin
  (`isAdminSession`). The pay button is a `LeadForm`, so Turnstile is
  verified by the lead gate before a Checkout Session is opened.
- The admin's buttons (`DocumentActions`, a `ui` field) call one Server
  Action, `runInvoicingAction`, which checks the session itself: a Server
  Action is a public endpoint and the collections' access rules do not reach
  it.
- Any active promo code works on any invoice (the owner's choice; do not add
  a cap). A change to what an invoice holds changes the privacy policy
  (`src/seed/legal.ts`) in the same pull request. `e2e/invoice.spec.ts` holds
  the round trips and runs axe on both pages, which the sitemap walk never
  reaches.
