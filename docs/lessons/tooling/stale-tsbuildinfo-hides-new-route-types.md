<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A stale `tsconfig.tsbuildinfo` can reject a route that typegen just added

**Date:** 2026-11-05
**Category:** tooling

## What happened

After adding `src/app/(frontend)/work/[slug]/page.tsx`, `pnpm run typecheck`
failed with:

```
error TS2344: Type '"/work/[slug]"' does not satisfy the constraint 'AppRoutes'.
```

`next typegen` had run first and printed "Types generated successfully", and
both `.next/types/routes.d.ts` and `.next/dev/types/routes.d.ts` listed
`"/work/[slug]"` in `AppRoutes`. Running the check again gave the same errors.

## Why

`tsconfig.json` sets `"incremental": true`, so `tsc` reuses
`tsconfig.tsbuildinfo` from the previous run. Here that reuse missed the
change to the regenerated declaration files and kept checking against the old
`AppRoutes` union. The cause was the build info, not the code: with the file
moved aside, the same command passed with no change to any source file.

## The rule

When a typecheck rejects a route that `next typegen` has just generated, check
that the route is in `.next/types/routes.d.ts`. If it is, move
`tsconfig.tsbuildinfo` aside (it is gitignored) and run the check again
before changing any code. Never "fix" such an error with a cast or by
loosening `PageProps`.
