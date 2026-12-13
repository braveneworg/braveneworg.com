<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# src/lib/ — Server layer

Read with [`src/AGENTS.md`](../AGENTS.md). Deeper rules:
[`repositories/AGENTS.md`](repositories/AGENTS.md) (content reads, prices),
[`services/AGENTS.md`](services/AGENTS.md) (the audit fee, audit capacity,
invoicing).

## Layout

- `actions/` — Server Actions, `'use server'` at top. Every action validates
  its args with Zod, wraps work in `try`/`catch`, and revalidates as needed.
- `services/` — business logic; components stay presentation-focused.
- `validation/` — Zod schemas for all external input.
- Mark server-only modules with `'server-only'` (specs mock it:
  `vi.mock('server-only', () => ({}))`).

## Logging

- Server code logs only through `logger` (`src/lib/logger.ts`), winston
  (owner's choice, 2026-11-26), as `logger.error(message, details)`: never
  `payload.logger`, never `console`, never a helper of a file's own. Each
  line is one JSON object written through the console method of its level
  (an error by `console.error`, so to stderr), and an `Error` among the
  details keeps its name, message and stack. Every error line is also handed
  to the reporter set with `reportErrorsTo`, Sentry once it is started, with
  its message and the Error and none of the other details. The reporter is
  kept on `globalThis`: Next bundles the logger into the instrumentation and
  into each route apart, so state in the module is not shared.
  See `docs/lessons/react-nextjs/module-state-was-not-shared-across-server-bundles.md`.
  Payload's own
  messages and the CLI scripts (`scripts/`) stay on Payload's logger: its
  config takes no winston logger. Vercel drains the logs to Axiom
  (`docs/axiom-setup.md`).

## Lead forms

- Every lead form posts to a Server Action that hands the form data to the
  lead gate (`src/lib/lead-gate.ts`): parse, honeypot, rate limit, Turnstile,
  with the form's own unverified-policy and messages. The action keeps only
  its side effect. Turnstile facts (host, script, token field, site key) live
  in `src/lib/turnstile.ts`; `TurnstileService.verifySubmission` is the one
  way to ask about a token.
- In the browser a lead form is built on `LeadForm`
  (`src/components/forms/lead-form.tsx`), the gate's twin: it owns the form
  element, the browser-side check, the alert, the honeypot, the Turnstile
  widget, the submit button and the swap to the thank-you, and a form passes
  its schema, action, fields and thank-you. The shell hands the widget each
  answer of the action: Cloudflare redeems a token once, so every answer
  needs a fresh one or the retry is refused. Never render `Turnstile` or the
  honeypot in a lead form by hand. The skeleton is tested once, in
  `lead-form.spec.tsx`; a form's spec holds only what is its own. Every form
  starts from `FORM_IDLE`, so what a form's state adds to `FormState` is
  optional.
  See `docs/lessons/react-nextjs/a-spent-turnstile-token-refused-every-retry.md`.
- What every lead form shares beyond the gate is in
  `src/lib/validation/form-fields.ts` (`optionalWebsite`, `requiredWebsite`,
  `leadSourceFields`), the admin's `source` group in `sourceField`
  (`src/lib/fields/source.ts`), and the line that offers the email and phone
  after an error in `OtherChannels`.

## Emails after a write

- An email that follows a write never undoes it. Hand the sends to
  `emailsAfterWrite` (`services/emails-after-write.ts`) with the words for
  the log and the id of what was stored: it waits for every send, logs each
  failure once and never throws. Never write that `try`/`catch` or
  `Promise.allSettled` at a call site. A send that is the whole of the
  action (the contact message, the visitor's promo code) is awaited bare,
  so its failure is the action's failure.
- Which notification address an email goes to is `EmailService`'s to know,
  the public email from Site settings included: a caller never passes the
  owner's address.

## Quote requests

- A quote request (`/quote`, `QuoteForm`, `submitQuoteRequest`) is a lead
  form like the others, for a visitor a package does not fit. It is stored
  first, in `quote-requests` (closed to the public, titled by `fullName`,
  which a field hook writes from the two names), then emailed to the public
  email from Site settings: no variable names that address.
- A failed email is logged and the visitor is still thanked; an unverified
  request is refused. The requester is sent nothing: the owner replies to
  every request by hand, and the copy promises "soon" and no time. Nothing
  on the site reads a request's status.
- The message is counted in words (`countWords`, 1,500 at most, with a
  20,000-character ceiling): the form's counter never blocks typing or
  pasting, and the schema refuses the send.
- A change to what the quote form collects changes the privacy policy
  (`src/seed/legal.ts`) in the same pull request. `e2e/quote.spec.ts` holds
  the round trip.

## Security headers

- The nonce CSP in `src/proxy.ts` is strict: no `'unsafe-eval'` in
  production, third parties limited to Turnstile, Stripe and (when enabled)
  Vercel Analytics and Google Analytics. Client code that probes `eval` trips
  it — see the Zod `jitless` setting.
- Whether search engines may crawl and index the site is one constant,
  `SITE_INDEXABLE` (`src/lib/seo/indexing.ts`), and it is `true`: the site is
  open to search engines. `robots.txt`, the layout's robots tag and the
  `X-Robots-Tag` header in `next.config.ts` all read it, and nothing else
  states any of the three. Closing the site again is a pull request of its
  own (README "Launch checklist"). A page that must stay out of search
  whatever the switch says states `noindex` in its own `metadata`.

## Google Analytics

- Google Analytics is opt-in, and off until `NEXT_PUBLIC_GA_MEASUREMENT_ID`
  holds a GA4 measurement ID (`googleAnalyticsId`,
  `src/lib/google-analytics.ts`, which also holds the Google tag's snippet
  and the hosts the CSP names). With an ID, `GoogleAnalytics` shows the
  consent banner and loads the tag only after "Allow": before that, nothing
  is requested from Google and no cookie is set.
- The answer lives in the browser's local storage
  (`src/lib/analytics-consent.ts`); the footer's "Cookie settings" asks
  again, and a no on a page that has the tag reloads it, since nothing else
  unloads a script. Advertising storage stays denied. The banner sits on top
  of the action bar below `lg` and never over it.
- The server sends the banner to every visitor, so a new one meets it in
  the first paint: mounted after hydration it was the last thing drawn and,
  on `/contact`, the Largest Contentful Paint. The inline script straight
  after it (`hideAnsweredBanner`, under the nonce) hides it before that
  paint from a visitor who answered, React removes it on hydration, and
  `noscript:hidden` keeps it off a page whose scripts do not run.
- A change to what is collected, to the cookies or to the banner's promise
  changes the privacy policy (`src/seed/legal.ts`) in the same pull request.
  `e2e/analytics-consent.spec.ts` holds all of it, with Google's hosts
  answered locally; every other spec starts as a visitor who refused.
  See `docs/lessons/testing/a-stand-in-script-hid-what-the-real-tag-sent.md`.
- The site sends Google Analytics ten key events and no more (owner's limit,
  2026-11-25): `KEY_EVENTS` in `src/lib/key-events.ts` is the whole list,
  and `sendKeyEvent` the one way to send one. It does nothing without the
  tag, so nothing is sent without a yes.
- Four are a press on a link (a phone number, an email address, the audit
  page, the quote page), read from the link's address by `keyEventForLink`
  and heard by one listener, `KeyEventClicks`, which `GoogleAnalytics`
  mounts beside the tag: never give a link a handler or a marker of its own
  for this. Five are a lead form the action accepted, never the press on its
  button: a form names its event in `LeadForm`'s `keyEvent`, and one that is
  no conversion (the invoice's pay button) names none. One is the audit fee,
  sent with its amount by `AuditCheckout` when the server confirms a payment
  made on that page. An event carries its name and nothing a visitor typed.
- The owner marks each name as a key event in the Analytics console by hand
  (README "Production setup"), so a renamed event is counted as nothing
  until it is marked again: do not rename one, and an eleventh takes the
  place of one of the ten. The payment is not Google's `purchase`, which must
  carry a transaction ID the browser does not have.

## Sentry

- Sentry reports errors, and nothing else, once `NEXT_PUBLIC_SENTRY_DSN`
  holds a DSN; without one nothing starts and
  the CSP names no Sentry host. It is sized for the free plan: no traces,
  logs, metrics or sessions, a replay only of a session that met an error,
  and a server error never reported twice from the browser.
- The privacy policy says Sentry does not store a visitor's IP address.
  That is true only while the project's Settings > Security & Privacy >
  "Prevent Storing of IP Addresses" is on: the browser sends its report
  straight to Sentry, so no code here can drop the address.
- The server starts it in `src/instrumentation.ts`: `onRequestError` for
  what is thrown, `reportErrorsTo` for every `logger.error` (in Node.js
  only; the edge runtime loads no logger), and the pino integration for
  Payload's own error messages. A line with an Error is reported as that
  Error, one without as an error message. The browser
  fetches the SDK only once the page has loaded, settled for five seconds
  and is idle, or at the first error (`src/lib/browser-sentry.ts`): starting
  it is the page's longest task, and at load it stood behind the first
  paint. Nothing imports `@sentry/nextjs` in client code but that loader.
- What a report may hold is `DATA_COLLECTION` and `scrubEvent`
  (`src/lib/sentry.ts`): SDK 11 collects bodies, cookies, headers and local
  variables unless told not to. A replay starts on no token page and blocks
  every link to one, because its first snapshot skips
  `beforeAddRecordingEvent` and `maskAttributes` leaves `href` alone.
- `buildTimeInstrumentation` stays off: on, it rewrote the bundled MongoDB
  driver and no page built. A change to what a report or a replay holds
  changes the privacy policy (`src/seed/legal.ts`) in the same pull request.
