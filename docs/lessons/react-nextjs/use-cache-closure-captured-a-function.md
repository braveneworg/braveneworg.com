<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A `'use cache'` closure captured a function and the build failed

**Date:** 2026-11-08
**Category:** react-nextjs

## What happened

The repositories were folded into one `createDocumentReader(descriptor)`
factory. Inside it, a cached closure called a sibling closure:

```ts
const read = async (slug, draft) => {
  /* payload.find */
};

const readPublished = async (slug: string) => {
  'use cache';
  cacheTag(...tags);
  return read(slug, false);
};
```

Every unit test passed, typecheck passed, lint passed, the branch was
pushed and the PR opened. CI then failed in `next build` at "Collecting
page data" with, for every route that read content:

```
Error: Functions cannot be passed directly to Client Components unless you
explicitly expose it by marking it with "use server".
```

A production build had not been run locally before the push.

## Why

A `'use cache'` function's free variables are captured and bound as
arguments so they can join the cache key (`use-cache.md`, "Cache keys").
Bound arguments cross the same serialisation boundary as props to a Client
Component, so a captured function is refused with that message. `read` was
a function; `collection`, `depth` and `tags` were values and would have been
fine. Vitest never sees this: under it, `'use cache'` is a string with no
effect.

## The rule

- Inside a `'use cache'` function, reference only module-level functions
  and plain values. If a helper is needed, define it at module level and
  pass the captured values to it as arguments.
- A change to anything under `'use cache'`, to a route file's exports, or
  to how a route loads data is not verified until `pnpm run build` has run.
  The unit gate cannot see these. Run the build before the push, against a
  throwaway Mongo with placeholder env if the worktree has no `.env`
  (the recipe is in the project memory under "dev server without .env").

## Generalisation

A gate that cannot observe a failure mode is not a gate for it. When a
change touches a compiler feature the tests stub out, the compiler is the
test, and it has to run before anyone else is asked to look.
