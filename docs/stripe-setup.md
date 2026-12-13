<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Stripe setup for the audit fee and invoices

How payments work in this site and what to set up, in order, for local work,
Preview and Production. Every audit costs $250; the amount is read from the
**Website audit** price under **Pricing** in `/admin`, the same setting every
page writes where its copy names the audit's price, so the charge and the site
can never disagree. The design decisions are in
[`docs/adr/0001-embedded-checkout-over-hosted.md`](adr/0001-embedded-checkout-over-hosted.md).

## What you do in Stripe

The owner's checklist. Everything here happens in the Stripe dashboard or in
Vercel; the sections below hold the detail.

### To take the $250 payment

1. **Open and activate the account.** Register at
   <https://dashboard.stripe.com/register> for Brave New Org, LLC and finish
   **Activate your account**: business details, the bank account payouts go
   to, and identity. Until it is activated the account takes test payments
   only. If activation did not ask for the bank account, add it yourself:
   [The bank account for payouts](#the-bank-account-for-payouts). Detail:
   [1. The Stripe account](#1-the-stripe-account).
2. **Set what a client sees.** In **Settings → Business → Public details**,
   the business name, support email, phone and a **statement descriptor**
   the client will recognise on a card statement. In **Settings → Emails**,
   turn on **Successful payments** so Stripe sends the receipt.
3. **Copy the live keys.** Open the API keys page
   (<https://dashboard.stripe.com/apikeys>) and toggle from **sandbox mode**
   to **live mode**. Copy the **publishable key** (`pk_live_…`), then under
   **Standard keys** choose **Reveal live key** and copy the secret key
   (`sk_live_…`).
4. **Add the live webhook.** Still in live mode, follow
   [The webhook, step by step](#the-webhook-step-by-step) with the URL
   `https://www.braveneworg.com/api/stripe/webhook` (with `www`), and copy
   the **signing secret** (`whsec_…`) it ends with. The payload format must
   be **Snapshot**. Without this step, or with the wrong format, a client
   can pay and the site never learns of it: the request stays **Unpaid** and
   no "paid" email is sent.
5. **Put the three values in Vercel.** Project **Settings → Environment
   Variables**, **Production** environment: `STRIPE_SECRET_KEY`,
   `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` and `STRIPE_WEBHOOK_SECRET`.
6. **Deploy again.** A variable changed in Vercel reaches the site only on
   the next deployment. Merge the next pull request to `main`, or open the
   latest **CI** run on `main` in GitHub Actions and choose **Re-run all
   jobs**.
7. **Pay for one real audit and refund it.** Request an audit on the live
   site, pay with a real card, then refund the payment from the dashboard.
   The request in `/admin` should read **Paid**, both "paid" emails should
   arrive, and the webhook's page in Stripe should show the delivery as
   succeeded. Detail: [4. Production](#4-production).

### To take a discounted payment

Once the steps above are done, there is nothing more to set up in Stripe. A
client types the promo code into the form at `/audit`, the site works out the
percent, and Checkout charges the discounted price. What to know and check:

1. **Do not create coupons or promotion codes in the dashboard.** The codes
   live in `/admin` under **Promo codes**, not in Stripe, and Checkout shows
   no promo code box. A promotion code made in the dashboard is never asked
   for and takes nothing off.
2. **The coupons appear on their own.** The first discounted payment at each
   percent creates its coupon (`audit-50-off`, `audit-33-off`, `audit-20-off`,
   `audit-15-off`) in **Product catalog → Coupons**. Leave them as they are.
3. **Use the standard secret key.** It can create coupons. A restricted key
   has a permission per resource (**None**, **Read** or **Write**), and the
   site needs **Write** on the two it calls: Checkout Sessions and coupons.
   Without the second, a full-price audit still pays and a discounted one
   answers "Payment is unavailable right now"; Stripe's error in the logs
   names the permission to add.
4. **Pay for one discounted audit and refund it.** Request an audit with one
   of your codes (`pnpm list:promo-codes` prints the ones that are switched
   on), pay, and open the payment
   in the dashboard: the line reads $250, the discount is the code's percent,
   the total is what the pay button said, and the metadata holds `promoCode`.
   Then refund it. A refund does not give the code its redemption back: the
   redemption is the stored request, paid or refunded, and only deleting the
   request in `/admin` frees the slot.
5. **Turn a code off in `/admin`, not in Stripe.** Switch **Active** off on
   the code. Deleting a coupon in Stripe ends nothing: the next discounted
   payment makes it again.

The codes themselves are the site's side of this: production has them once it
has been seeded, one is flagged **Offered on the site** for the "Request one"
form, and those requests are emailed to `PROMO_NOTIFY_EMAIL`. README "Editing
the site" has the detail; [Promo codes](#promo-codes) below says what the code
does with Stripe.

### To take an invoice's payment

Nothing more is set up in Stripe. An invoice is paid with the same keys,
through the same webhook endpoint and the same two events as the audit fee.

1. **Send yourself one real invoice and pay it.** In `/admin`, write an
   invoice for a small amount to your own address, send it, open the link in
   the email and pay it with a real card. Within a few seconds the page should
   read **Paid in full**, the invoice in the admin should read **Paid** with
   the Stripe ids in its Payment group, you should be emailed "Paid: invoice
   INV-…" at the public email in Site settings, and the receipt should arrive
   at the address the invoice was sent to. Then refund the payment from the
   dashboard.
2. **A payment that arrives another way is not in Stripe at all.** A check, a
   bank transfer or cash is recorded on the invoice in the admin, and Stripe
   never hears of it.

[Invoices](#invoices) below has the detail.

## How a payment flows

1. The visitor submits the form at `/audit`. The request is stored as an
   **Audit Request** with a random **pay token**. Nobody is emailed: no link
   to pay is sent to the visitor and no "not paid yet" goes to the owner.
   Paying happens in this visit, and the first emails are sent when it is
   paid (README decisions log).
2. The thank-you offers **Pay $250 to confirm** and says to pay on this page.
   The button opens Stripe's Embedded Checkout in a modal; without JavaScript
   it is a plain link to the pay page (`/audit/pay/<token>`), which renders
   the same Checkout inline and is where a redirect-based payment method
   returns.
3. A Server Action (`startAuditCheckout`) creates one Checkout Session for the
   request (`ui_mode: embedded_page`, a Customer always created, the request
   id in the metadata) and remembers its id on the request. A second visit
   reuses the open session; an expired one is replaced, and so is an open
   one that charges anything but what is owed now, which is shut first (the
   owner changed the audit price after it was opened). While every audit
   slot is held (README "Audit capacity") it opens and reuses no session for
   an unpaid request: no fee is taken, and the visitor is offered the
   waitlist. A request that is already paid, or paid at Stripe ahead of the
   webhook, still reads "paid". A Checkout already on a screen when the last
   slot goes is not recalled, so one payment past the limit is possible.
4. The card is taken inside Stripe's iframe. Our page never sees card data.
5. Stripe posts `checkout.session.completed` to `/api/stripe/webhook`. The
   handler verifies the signature over the raw body, writes the payment onto
   the request (`payment.paidAt`, the session, Payment Intent and Customer
   ids, the amount) and sends two emails: "confirmed" to the requester, "paid:
   record the video" to the owner. A request with a `paidAt` is a **Paid
   Audit**; the admin list shows **Paid** or **Unpaid**.
6. Meanwhile the modal's completion callback asks `auditPaymentState`, which
   reads the request and, if the webhook has not landed yet, Stripe. It shows
   "Paid" or "on its way" but writes nothing. **The webhook is the only
   writer.**

Bank-debit methods settle later: `checkout.session.async_payment_succeeded`
is handled the same way as `completed`.

## Libraries

Installed, pinned exactly in `package.json`:

| Package                   | Version | Where it runs                        |
| ------------------------- | ------- | ------------------------------------ |
| `stripe`                  | 23.1.0  | Server: sessions, webhook signatures |
| `@stripe/stripe-js`       | 10.2.1  | Browser: loads Stripe.js             |
| `@stripe/react-stripe-js` | 7.0.1   | Browser: `EmbeddedCheckoutProvider`  |

Stripe.js is loaded from `js.stripe.com` when the pay button is pressed, never
bundled or self-hosted (Stripe's PCI requirement). The code imports
`loadStripe` from `@stripe/stripe-js/pure` for that. The bare package loads
Stripe.js as soon as it is imported, which put it, and Stripe's `__stripe_mid`
and `__stripe_sid` cookies, on every page of the site.
`e2e/stripe.spec.ts` checks every route in the sitemap.

## Environment variables

Three variables, listed in `.env.example`:

| Variable                             | What it is                                             | Where               |
| ------------------------------------ | ------------------------------------------------------ | ------------------- |
| `STRIPE_SECRET_KEY`                  | The account's secret key (`sk_test_…` or `sk_live_…`)  | Server only         |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | The publishable key (`pk_test_…` or `pk_live_…`)       | Sent to the browser |
| `STRIPE_WEBHOOK_SECRET`              | The signing secret of the webhook endpoint (`whsec_…`) | Server only         |

Test keys in development and Preview, live keys in Production. Without a
publishable key the form still takes requests and the thank-you offers no pay
button; without the secret key the pay button shows "Payment is unavailable
right now"; without the webhook secret every webhook is refused with 400 and
Stripe shows the endpoint as failing.

## 1. The Stripe account

1. Create the account at <https://dashboard.stripe.com/register> for the
   business (Brave New Org, LLC), and finish **Activate your account** before going
   live: business details, bank account, identity.
2. **Settings → Business → Public details**: the business name, support email
   and phone as they should appear on receipts and card statements. Set the
   **statement descriptor** to something the owner's clients will recognise.
3. **Settings → Payments → Payment methods**: cards and the wallets (Apple
   Pay, Google Pay, Link) are on by default. Leave bank debits off unless the
   owner wants to wait days for a $250 payment to settle.
4. **Settings → Emails → Successful payments**: turn on. Stripe then sends the
   receipt; the site's own "confirmed" email points at it instead of being one.
5. **Settings → Checkout and Payment Links → Appearance**: optional. The
   Embedded form inherits these colours; the site's navy is `#0b2545` and its
   accent blue `#1d5fd6`.
6. **Stripe Tax stays off.** Whether a recorded consultation is taxable in
   North Carolina is a question for the owner's accountant. If the answer is
   yes, enable Stripe Tax in the dashboard and add
   `automatic_tax: { enabled: true }` to `createCheckoutSession` in
   `src/lib/services/StripeService.ts`.
7. **Settings → Customer portal** is not needed: there are no subscriptions
   yet. The Customer that every payment creates is where Care Plan
   subscriptions attach later.

### The bank account for payouts

Stripe pays what clients have paid into one bank account. It is added in the
dashboard's settings, by an account **Owner** or **Admin**, with the
dashboard in live mode.

1. Click the **Settings** gear in the upper-right corner, then **Business**
   under **Account Settings**, and select the **Bank accounts and
   currencies** tab. Stripe's docs call the same place **Payout settings**
   and link it as <https://dashboard.stripe.com/settings/money-management>;
   if the menu has moved, the link is the way in.
2. Under **Settlement currencies and bank accounts**, click **Add a bank
   account** next to USD.
3. Stripe may ask for the password, or send a verification email, before it
   shows the form.
4. Enter the **routing number** (9 digits) and the **account number**. The
   account must be a **checking** account, and the numbers and the account
   holder's name must match the bank statement.
5. Click **Add bank account** to save.

To change the account later, click **Edit** next to it on the same page.

**Linked external accounts** (<https://dashboard.stripe.com/settings/linked-accounts>)
is a different setting: it lets Stripe read an account's details and does
not make it the one payouts go to.

The first payout is slow: after the first live payment, Stripe typically
schedules it to complete within 7–14 days. Later payouts follow the payout
schedule, which is set in the same payout settings. Sources:
[Receive payouts](https://docs.stripe.com/payouts) and
[Add a bank account for payouts](https://support.stripe.com/questions/add-a-bank-account-for-payouts).

## 2. Local development

Local work uses **sandbox mode** (Stripe's test environment, with `sk_test_…`
keys) and the Stripe CLI to forward webhooks.

```bash
# 1. Sign in to the account. `pnpm install` has already installed the CLI
#    (`@stripe/cli` in package.json), so nothing is installed by hand.
pnpm exec stripe login

# 2. Put the test keys in .env (dashboard.stripe.com/apikeys, in sandbox mode)
#    STRIPE_SECRET_KEY=sk_test_…
#    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_…

# 3. Start the site
pnpm run dev

# 4. In a second terminal, forward webhooks to it. The command prints a
#    signing secret (whsec_…): put it in .env as STRIPE_WEBHOOK_SECRET and
#    restart the dev server. The secret stays the same for this machine.
pnpm run stripe:listen
```

`stripe:listen` forwards the two events the webhook records to
`localhost:3000/api/stripe/webhook`. `scripts/stripe-listen.spec.ts` fails if
the script and the route stop agreeing on the path or the events. When the
dev server is on another port, name it after the script, and the later
`--forward-to` replaces the script's own:

```bash
pnpm run stripe:listen --forward-to localhost:3100/api/stripe/webhook
```

Then request an audit at <http://localhost:3000/audit>, press **Pay $250 to
confirm**, and pay with a test card: `4242 4242 4242 4242`, any future expiry,
any CVC, any ZIP. `4000 0025 0000 3155` forces a 3-D Secure challenge;
`4000 0000 0000 9995` declines. The `stripe:listen` terminal shows the event
and the `200` from the webhook; the request in `/admin` flips to **Paid** and
both "paid" emails go out through Resend (if `RESEND_API_KEY` is set; otherwise
the failure is logged and the payment is still recorded).

To replay an event without paying again:

```bash
pnpm exec stripe trigger checkout.session.completed
```

A triggered session carries no `auditRequestId` metadata, so the webhook
answers 200 with `outcome: "ignored"`. That proves the signature path; use a
real test payment to prove the write.

## The webhook, step by step

A deployed site (Preview or Production) is told about a payment through a
webhook made in the Stripe dashboard. Local work needs none: `stripe:listen`
above stands in for it. Make one webhook per mode: in sandbox mode for
Preview, in live mode for Production.

1. Open the **Webhooks** tab in **Workbench**
   (<https://dashboard.stripe.com/webhooks>) and click **Create an event
   destination**.
2. Events from: **Your account**.
3. Payload format: **Snapshot**, not the recommended **Thin**. Leave the API
   version at the account default. The handler reads the Checkout Session
   out of the event (`event.data.object` in
   `src/app/(frontend)/api/stripe/webhook/route.ts`), and a thin event does
   not carry it, so the payment would never be recorded.
4. Select two events, `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`, then **Continue**.
5. Destination type: **Webhook endpoint**, then **Continue**.
6. **Endpoint URL**: the site's host followed by `/api/stripe/webhook`. It
   must be HTTPS in live mode. Save.
7. On the destination's page, reveal the **signing secret** (`whsec_…`) and
   copy it into `STRIPE_WEBHOOK_SECRET` for that environment in Vercel, then
   deploy again.

The same page lists every delivery with the status the site answered: 200 is
handled, 400 means the secret is wrong, 500 means the site failed to record
the payment and Stripe will retry.

## 3. Preview (Vercel)

1. In the Vercel project, **Settings → Environment Variables**, add the three
   variables to the **Preview** environment with **test** keys.
2. Make a webhook in **sandbox mode**
   ([The webhook, step by step](#the-webhook-step-by-step)) with the preview
   URL `https://<preview-host>/api/stripe/webhook`. Copy its signing secret
   into `STRIPE_WEBHOOK_SECRET` for Preview.

Preview deployments are made by hand with `vercel deploy` (see README
"Production setup"), and each gets its own host, so the endpoint URL is only
right for one preview at a time. For a one-off check, `stripe listen` against a
preview URL works as well.

## 4. Production

1. On the API keys page (<https://dashboard.stripe.com/apikeys>), toggle from
   **sandbox mode** to **live mode** and copy the live keys.
2. Add the three variables to the **Production** environment in Vercel:
   `STRIPE_SECRET_KEY=sk_live_…`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_…`
   and, after the next step, `STRIPE_WEBHOOK_SECRET`.
3. Make a webhook in **live mode**
   ([The webhook, step by step](#the-webhook-step-by-step)) with the URL
   `https://www.braveneworg.com/api/stripe/webhook`. Copy the signing secret
   into `STRIPE_WEBHOOK_SECRET` for Production. The host is the one Vercel
   serves (`www`), not the bare domain it redirects: a 308 would drop the
   POST body.
4. Deploy (a merge to `main` runs the `deploy` job once the gates pass), then
   pay for a real audit with a real card and refund it from the dashboard. Check
   that the request in `/admin` reads **Paid**, that both emails arrived and
   that the webhook's page in Stripe shows the delivery as succeeded.
5. On that page, keep an eye on failed deliveries for the first weeks. Stripe
   retries every answer but a `2xx`, a `400` as much as a `500`: in live mode
   it sends the event again for up to three days, with exponential backoff. A
   `400` means the signature did not match, most often a wrong
   `STRIPE_WEBHOOK_SECRET`; fix the secret within those three days and the
   retries land.

## Promo codes

A request stored with a promo code pays the discounted price. Nothing is set
up in the Stripe dashboard for it; the code does the work.

1. **Coupons.** The site keeps one Stripe Coupon per percent, with a fixed id
   (`audit-50-off`, `audit-33-off`, `audit-20-off`, `audit-15-off`), `once`,
   named `33% off` and so on. `StripeService.ensureCoupon` reads the coupon
   by id and creates it the first time a request with that percent reaches
   Checkout, so the coupons appear in **Product catalog → Coupons** on their
   own, in sandbox mode and live mode separately. Do not delete them; a deleted
   coupon is made again on the next payment, and nothing is lost.
2. **The session.** The Checkout Session keeps the full-price line item and
   adds `discounts: [{ coupon }]`, so Stripe does the arithmetic and the
   receipt shows the list price, the discount and the total. The code rides
   in the metadata of the session and its Payment Intent as `promoCode`, so
   a payment can be traced to its code in the dashboard.
3. **The number.** The percent is fixed on the request when it is stored, and
   Stripe rounds the discount to the cent the way `discountedAmount` in
   `src/lib/promo-code.ts` does, so the thank-you, the pay page and the
   receipt all read the same amount ($167.50 for 33% off $250).
4. **Checking.** After the first discounted payment in each mode, open the
   payment in the dashboard: the line shows $250, the discount the coupon's
   percent, and the metadata the code. **Product catalog → Coupons** lists the
   coupon with one redemption.
5. **Adding a percent.** A new ladder step with a percent no coupon exists for
   needs nothing in Stripe either; the coupon is made on first use.

## Invoices

An invoice is paid through the same Embedded Checkout as the audit fee, on
the invoice's own page (`/invoice/<token>`). Why invoices are built here and
not on Stripe Invoicing is in
[`docs/adr/0003-invoicing-in-the-site-over-stripe-invoicing.md`](adr/0003-invoicing-in-the-site-over-stripe-invoicing.md).

1. **The session.** The client presses **Pay** on the invoice page. The press
   goes through the lead gate, so Turnstile is verified before anything is
   asked of Stripe. `InvoicePaymentService.startCheckout` then opens one
   Checkout Session with one line, **Invoice INV-…**, at the invoice's total.
   A promo code the invoice took is applied as the coupon for its percent,
   the same coupons the audit uses, so the receipt shows the total, the
   discount and what was paid.
2. **Whose payment it is.** The session's metadata carries `invoiceId` where
   an audit's carries `auditRequestId`. The webhook reads which of the two is
   there (`CheckoutService.completed`) and hands what the session collected
   to the service that owns the write
   (`InvoicePaymentService.recordPayment`). Nothing else tells an invoice's
   payment from an audit's.
3. **Never twice.** A paid invoice is given no session. Neither is one whose
   remembered session Stripe already reports as paid or settling, which
   covers the seconds before the webhook lands. A session that would charge
   an amount the invoice no longer shows (a promo code was entered after the
   card form was opened) is expired and replaced.
4. **Two writers.** An invoice becomes paid when the webhook records a
   payment, or when the owner records one that arrived outside Stripe.
   Recording a payment and cancelling an invoice both expire the open session
   first, and both refuse while Stripe has the money or is settling it.
5. **When the two collide anyway.** If Stripe collects an invoice that was
   already recorded as paid, or had been cancelled, the webhook writes
   nothing over what the owner did. It logs the event, answers
   `not-payable`, and emails the public email in Site settings a message
   headed "Check invoice INV-…" that says what to refund.
6. **The receipt.** The site emails the client its own receipt when an invoice
   becomes paid, by either writer. It does not rely on Stripe's receipt
   emails.
7. **An estimate** is never payable and never reaches Stripe.

## What the owner sees

- **Audit requests** in `/admin` carry a **Payment** column (Paid / Unpaid)
  and a read-only **Payment** group with the Stripe ids, the amount and when it
  was paid. Nothing in that group is edited by hand; the webhook writes it.
  The read-only **Promo** group beside it holds the code, the percent and the
  discounted amount fixed when the request was stored.
- The status pipeline (New, Contacted, Audit sent, Won, Lost) is separate from
  payment on purpose: a paid request is a video to record within two business
  days. An unpaid one sent no email and holds no audit slot; it shows only in
  the admin.
- **Invoices** in `/admin` carry a **Status** column (Draft, Sent, Overdue,
  Paid, Cancelled) and a read-only **Payment** group: how it was paid
  (Stripe, check, bank transfer or cash), when, the amount, and the Stripe
  ids when Stripe collected it. The **Promo** group holds the code the invoice
  took and its percent.
- Refunds are made in the Stripe dashboard. The site does not model them; the
  internal note on the request is the place to record one. A refunded invoice
  still reads Paid in the admin.
- Changing the price: edit the **Website audit** price under **Pricing** in
  `/admin`. The next Checkout Session charges the new amount, and every page
  that names the audit's price by its token, `{{auditPrice}}`, shows it. A
  re-seed leaves the setting alone; the business plan should be updated to
  match.

## Security notes

- The pay token is 32 random bytes as hex, issued when a request is stored and
  never the document id. Anyone with it can pay for that audit and see that it
  is paid, nothing more. The actions that take it validate it with Zod and
  rate-limit by IP.
- An invoice's token is the same kind of key, given when the draft is
  created. Anyone with it can read that invoice and pay it. The invoice
  number is shown on the page for the client to quote and opens nothing; a
  draft's token answers 404 to everyone but a browser signed in to the admin.
- The invoice page's pay button is refused without a Turnstile token, and its
  promo code field is rate-limited on the promo limiter.
- The admin's invoicing buttons call one Server Action, which checks for an
  admin session itself: a Server Action can be posted to by anyone, and the
  collections' access rules do not reach it.
- The webhook verifies every event over the raw request body with
  `stripe.webhooks.constructEvent`; an unsigned or mis-signed request is a 400.
  The handler is idempotent: a request already paid is left alone when Stripe
  retries.
- Card data never touches the site: the form is Stripe's iframe. The CSP allows
  only Stripe's hosts for it; see `src/lib/security-headers.ts`.
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` are server-only. Only the
  publishable key reaches the browser, by design.
