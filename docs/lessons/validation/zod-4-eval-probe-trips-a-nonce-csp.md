<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Zod 4 probes `eval`, which a strict CSP reports on every page

**Date:** 2026-11-05
**Category:** validation

## What happened

Lighthouse CI scored best-practices 0.96 on every page, below the budget of
one. The failing audit was `inspector-issues`, "Content security policy",
with no URL. A `securitypolicyviolation` listener in Playwright showed:

```
script-src  blocked: eval  source: /_next/static/chunks/7648-….js
```

The chunk was Zod's. Zod 4 builds object parsers with `new Function(...)`
when it can, and decides whether it can with a `Function("")` probe the first
time an object schema is created. The site's nonce CSP has no
`'unsafe-eval'`, so the browser refused the probe and logged a violation.
Zod catches the error and falls back, so nothing broke. The violation still
counted against the page.

The audit form's schema runs in the browser, and its module sat in a chunk
loaded on every page, so every page logged the violation, not just `/audit`.

## The rule

Any module that builds Zod schemas and can reach the browser sets
`z.config({ jitless: true })` before creating a schema (see
`src/lib/validation/audit-request.ts`). Jitless parsing skips the probe
entirely; the speed difference does not matter for form validation.

## Generalisation

A strict CSP turns a library's feature detection into a reported violation,
even when the library handles the refusal. When `inspector-issues` names CSP
with no URL, listen for `securitypolicyviolation` in a real browser; the
`sourceFile` names the culprit chunk.
