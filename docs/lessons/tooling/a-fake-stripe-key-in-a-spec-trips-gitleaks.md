<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A fake Stripe key in a spec trips gitleaks

**Date:** 2026-11-08
**Category:** tooling

## What happened

`StripeService.spec.ts` stubbed the environment with
`STRIPE_SECRET_KEY` set to `sk_test_` followed by the word "placeholder". The pre-commit secret scan refused
the commit:

```
RuleID: stripe-access-token
File:   src/lib/services/StripeService.spec.ts
```

## Why

gitleaks' `stripe-access-token` rule matches
`(sk|rk)_(test|live|prod)_[0-9a-zA-Z]{10,99}`. "placeholder" is eleven
letters, so the stub looked exactly like a key. The scanner cannot know a
value is fake; it knows the shape.

## The rule

- A fake Stripe secret key in a spec or a doc stays under ten characters
  after the prefix, or breaks the shape another way: `sk_test_fake`, or the
  `sk_test_…` ellipsis the setup guide uses.
- The same applies to any other provider with a shape rule: before choosing
  a placeholder, run `gitleaks protect --staged --no-banner` and read what
  it flags rather than guessing at the pattern.
- Never answer the scanner with an allowlist entry for a spec: the next real
  key pasted into that file would pass too.

## Generalisation

Secret scanners match shapes, not intent. Choose placeholders that do not
have the shape.
