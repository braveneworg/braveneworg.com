<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A guard on one URL missed the GraphQL login

**Date:** 2026-11-11
**Category:** payload

## What happened

The admin login was put behind a Turnstile challenge in `src/proxy.ts`: the
proxy refused `POST /api/users/login` unless the request held the signed pass
or carried a token Cloudflare accepted. The unit specs and the e2e test all
posted to that one path, and all passed.

Payload also logs in through GraphQL. `POST /api/graphql` with

```graphql
mutation {
  loginUser(email: "…", password: "…") {
    token
  }
}
```

reached the same login with no challenge at all. Nothing was exploited; it
was found by reading the guard while working on something else. Payload's
lockout after five failed attempts still applied, so the hole removed the
challenge, not every limit.

## Why

The guard matched a URL, and a URL is one door. In Payload the REST endpoint,
the GraphQL resolver and the Local API are three callers of one function,
`loginOperation`. A proxy sees paths and cannot tell that a GraphQL body is a
login without parsing it, aliases and batches included.

The tests could not see it either. They asked "is this path refused?", which
is the question the implementation answered, not "can anyone log in without
the challenge?".

## The rule

- Guard a Payload operation with a collection `beforeOperation` hook on that
  operation (`operation === 'login'`), not by matching its URL. The hook runs
  first, before the credentials are read, for REST and GraphQL alike.
  `req.payloadAPI === 'local'` is this server's own code and is left alone.
- Refuse with `new APIError(message, 403)`. Payload answers an `APIError`
  below 500 with its own message and status, in the
  `{ errors: [{ message }] }` shape the admin's forms read.
- A module the Payload config imports is loaded by the Payload CLI and the
  seed outside Next.js, where `import 'server-only'` throws. A hook that
  needs a server-only module imports it inside the hook, when it runs.
- Verify a Turnstile token in one place. Cloudflare redeems each token once,
  so a second check of the same token fails in production, and the published
  test secret, which accepts anything, will not show it.
- When a guard is added, list every route to the thing guarded (for an auth
  collection: REST, GraphQL, Local API) and test the guard through each one
  that a visitor can reach. `e2e/login-challenge.spec.ts` logs in by REST and
  by GraphQL.

## Generalisation

A check placed on the way in protects that way in. Put the check on the thing
being protected, at the point where every route to it has already merged, and
write the test as the attacker's question rather than the implementation's.
