<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A spent Turnstile token refused every retry

**Date:** 2026-11-15
**Category:** react-nextjs

## What happened

The owner sent a message through the live contact form and got "Something
went wrong and your message was not sent". The cause was the email send on
the server. Reading the form for it showed a second fault behind the first:
pressing "Send message" again on the same page could never work, even once
the email did.

The first press carried the widget's token, the lead gate verified it with
Cloudflare, and then the send failed. The form stayed on the page with the
same token still in its hidden input. Cloudflare redeems a token once, so
the second press was answered "We could not confirm the message came from a
person. Turn on JavaScript and try again", to a visitor with JavaScript on.
The audit form had the same fault: a promo code switched off since Apply is
answered after the token is verified, so removing the code and sending again
was refused.

The specs could not see it. Every form spec mocked the widget away, and the
local and CI keys are Cloudflare's test keys, whose token passes any number
of times.

## Why

The widget was treated as something that fills a field once. A token is a
single use of a check, and a form that stays on the page after an answer has
used it. Nothing told the widget an answer had come back.

## The rule

- A lead form is built on `LeadForm`
  (`src/components/forms/lead-form.tsx`). The shell renders the widget and
  hands it the action's state, `<Turnstile … resetOn={answer} />`: each new
  answer resets the widget, which clears the token and fetches another. A
  form never renders the widget itself, so it cannot leave the reset out.
- `lead-form.spec.tsx` holds the spec for it, once for every form ("hands
  the widget each answer, so a retry carries a fresh token"). A form's own
  spec does not repeat it.
- Anything else that puts the widget in a form that stays on the page after
  an answer hands it that answer the same way.
- For a few seconds after an answer the new token is not there yet. A form
  whose policy is `refuse` answers a press in that gap with its
  not-a-person message; that is the same answer a press before the first
  token gets, and it is not fixed here.

## Generalisation

Anything spent by the server has to be replaced in the browser before the
next attempt: a captcha token, a one-time code, an idempotency key. Test
keys that always pass hide it, so the retry path needs a test of its own.
