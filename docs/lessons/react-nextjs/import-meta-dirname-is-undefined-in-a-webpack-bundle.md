<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `import.meta.dirname` is undefined in a webpack bundle

**Date:** 2026-11-08
**Category:** react-nextjs

## What happened

`pnpm run build` failed in CI on PR #22 while collecting page data for
`/styleguide`:

```
TypeError: The "path" argument must be of type string. Received undefined
    at 68057 (.next/server/app/(frontend)/styleguide/page.js:1:10733)
```

`src/seed/media.ts` held the seeded uploads' alt text and, at module scope,
the directory they live in:

```ts
export const MEDIA_DIR = path.join(import.meta.dirname, 'media');
```

The seed runs under tsx, where `import.meta.dirname` is a string, and every
spec passed. But the styleguide's block examples import the seed data, so
webpack bundled the module for the `/styleguide` page, and inside a webpack
bundle `import.meta.dirname` is `undefined`. The `path.join` ran at import
time and took the page down before it rendered.

## Why

A seed module is not seed-only once anything under `src/app` or
`src/components` imports it: it is app code, compiled by webpack with
webpack's `import.meta`. The unit tests could not catch this, because Vitest
and tsx both provide `import.meta.dirname`; only `next build` runs the code
the way production does, and the pre-push gate does not build.

## The rule

- A module the app imports holds data and pure functions only. Anything that
  resolves a filesystem path lives in a module only the seed (or script)
  imports: here `src/seed/media-files.ts`, imported by `run.ts` alone.
- Even there, resolve the path inside the function that needs it, never at
  module scope, so an import can never throw.
- A change that adds a module to the app's import graph is checked with
  `pnpm run build` before it is pushed, not only with the gate.

## Generalisation

"Works under tsx and Vitest" says nothing about webpack. Node's runtime
conveniences (`import.meta.dirname`, `process.cwd()`-relative paths, file
reads) belong behind a function in a module the bundler never sees.
