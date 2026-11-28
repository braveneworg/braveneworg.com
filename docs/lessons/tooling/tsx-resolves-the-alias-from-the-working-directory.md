<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# tsx resolves the `@/` alias from the working directory

**Date:** 2026-11-14
**Category:** tooling

## What happened

`scripts/backup/cli.ts` needed the store id inside a Blob token, which
`src/lib/blob-origin.ts` already parses, so it gained:

```ts
import { blobStoreId } from '@/lib/blob-origin';
```

The backup specs passed, the type check passed and lint passed. The full
`pnpm run test:run` then failed three cases of
`scripts/script-import-safety.spec.ts`, for `backup/cli.ts` and the two
modules that import it:

```
Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@/lib' imported from
…/scripts/backup/cli.ts
```

## Why

`@/` is a `paths` entry in `tsconfig.json`. Vitest and `tsc` read it from
the project, so both were satisfied. tsx finds its `tsconfig.json` from the
directory it is started in, and that spec starts tsx in an empty temporary
directory on purpose. There the alias is an unknown package name. The two
entry scripts had always imported through `@/` and worked, because
`pnpm backup:media` starts tsx at the repository root; that made the alias
look safe everywhere under `scripts/`.

## The rule

- A module listed in `scripts/script-import-safety.spec.ts` imports nothing
  through `@/`. It takes what it needs from `src/` as a parameter, and the
  entry script, which runs from the repository root, imports it and hands it
  in: `productionBlobStore(env, blobStoreId)`. That is the same shape as the
  injected Blob client and `fetch` in `media-archive.ts`.
- Do not reach for `../../src/…` instead: the repository bans that
  traversal.
- After changing the imports of anything under `scripts/`, run
  `pnpm exec vitest run scripts/script-import-safety.spec.ts`. The folder's
  own specs will not notice.

## Generalisation

An alias is configuration, and every runner finds its configuration its own
way. A module that passes under the test runner has been resolved by the
test runner's rules only; check it under the tool that runs it for real.
