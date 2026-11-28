<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A hook that never read stdin failed the run with EPIPE

**Date:** 2026-11-07
**Category:** testing

## What happened

With the dash fix in place, the CI unit-test step was run in full in a Linux
container. Every test passed and the run still failed:

```
Vitest caught 5 unhandled errors during the test run.
Error: write EPIPE
 ❯ runHook scripts/husky-test-utils.ts
```

The errors came from `commit-msg-hook.spec.ts`, `post-merge-hook.spec.ts` and
`pre-commit-hook.spec.ts`. CI had never shown them: `bail: 1` stopped the run at
the pre-push failure first.

## Why

`runHook` ends the child's stdin with `child.stdin.end(stdin)`, an empty string
when a spec passes none. Most hooks never read stdin and exit quickly. Writing
to a pipe whose reader has gone raises EPIPE. On Linux even the empty write can
hit it; on any platform a write larger than the pipe buffer always does. Node
emits it as an `error` event on `child.stdin`, and with no listener that is an
uncaught exception, which vitest counts against the run.

## The rule

- **Give every child stdin you write to an `error` listener.** In `runHook`,
  EPIPE is ignored, since a hook may exit without reading stdin and git ignores
  it the same way when it feeds pre-push its ref lines. Any other error rejects.
- `scripts/husky-test-utils.spec.ts` pins it with a 1 MiB stdin to a hook that
  never reads it, which raises EPIPE every time on macOS and Linux alike.

## Generalisation

A test can pass while the run fails. An event the code never listens for is not
handled; it is just not observed until a platform raises it.
