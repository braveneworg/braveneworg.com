<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# 2. Count a promo code's redemptions at submission, not at payment

Date: 2026-11-11

## Status

Accepted. Amended 2026-11-18: the confirmation email this record named was
removed with the emailed link to pay (README decisions log), so it no longer
appears below, and one consequence was added. Amended 2026-12-13: an open
Checkout Session that charges a price the owner has since changed is
replaced (owner's decision), stated with the last consequence.

## Context

A tiered promo code steps down as it is used: three requests at 33% off, three
at 20%, three at 15%, then 15% for good. Something has to decide which step a
request lands on, and the audit flow has two moments it could be decided at:
when the request is stored (the visitor presses "Request a website audit") and
when the fee is paid (the Stripe webhook lands, minutes or days later, or
never).

The two moments give different answers whenever requests are unpaid. If the
count is taken at payment, a visitor who applied a code and saw "$167.50 with
EAKWTMC, 33% off" can reach the pay page and be charged $200, because two
other requests paid first. If the count is taken at submission, three unpaid
requests can hold the 33% slots while a fourth, ready to pay, gets 20%.

There is no stored counter on the code either way: the count is the number of
audit requests that hold the code, read live.

## Decision

A code is redeemed when a stored audit request takes it. The request's
`promo` group fixes the code, the percent and the discounted amount then, and
the thank-you, the pay page and the Checkout Session all charge that number. Unpaid requests keep their slot until the owner
deletes them.

Consequences the decision accepts:

- The price a visitor is shown before they submit is the price they pay. The
  Apply button's quote and the stored discount can differ only if another
  request is stored between the two, which is seconds, not days.
- A code's slots can be held by requests that never pay. The owner sees every
  request in the admin, and deleting an unpaid one frees its slot; the code's
  **Standing** column reads the live count. The ninth slot is not the end of
  the code anyway: it continues at 15% until switched off.
- Two requests stored in the same instant may both count the same number of
  earlier redemptions and both land on the same step. A ladder is a courtesy
  to early requesters, not an accounting constraint, so this is accepted over
  a lock or a stored counter.
- Since 2026-11-18 no link to pay is emailed. A requester who leaves before
  paying fills in the form again, and that second request is a second
  redemption of the code, on whatever step it has reached. Deleting the first
  unpaid request frees its slot, as above.
- The webhook stays the only writer of `payment` and writes nothing about the
  code. The coupon it sees was chosen from the stored percent.
- What is fixed is the percent. The charge applies it to the Website Audit
  service's price at the moment of payment, as every request is charged
  today; the stored `promo.amount` records the price quoted when the request
  was stored. The two differ only if the owner changes the price between the
  request and the payment, which the README already names as a decision to
  make with the seed and the plan. A Checkout Session already open when the
  price changes charged the old price until it expired, up to a day later.
  Since 2026-12-13 the pay step shuts such a session and opens one at the
  price as it is now, as an invoice's does.

## Alternatives considered

- **Count at payment.** Exact for the owner's ledger, and the number the
  visitor was shown would sometimes be wrong at the moment they pay. Refused:
  a price that changes between the form and the card is the one thing a wary
  buyer will not forgive.
- **Reserve at submission, release after a day unpaid.** Correct in both
  directions and a job scheduler the site does not have. Deleting an unpaid
  request by hand does the same, once, for the few codes this is for.
- **A stored counter on the code.** Simpler to read, and wrong as soon as a
  request is deleted. The count derived from the requests is always right.

## Reversal

Counting at payment later means moving the quote from `submitAuditRequest`
into `AuditPaymentService.openSession`, storing only the code at submission,
and telling the thank-you that the discount is "up to" the percent shown. The collection, the ladder and the coupons stay
as they are.
