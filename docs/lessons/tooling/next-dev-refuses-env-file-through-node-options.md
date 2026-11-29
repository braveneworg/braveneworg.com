<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `next dev` refused a `--env-file` passed to Node

**Date:** 2026-11-07
**Category:** tooling

## What happened

A local run needed environment variables without writing a `.env` (the
file is protected in this environment). The seed accepted Node's flag:

```bash
pnpm exec tsx --env-file=/path/to/vars scripts/seed.ts   # works
```

The dev server did not:

```bash
node --env-file=/path/to/vars node_modules/next/dist/bin/next dev
# node: --env-file= is not allowed in NODE_OPTIONS
```

## Why

`next dev` starts a child process for the server and forwards the parent's
Node flags to it through `NODE_OPTIONS`. Node accepts `--env-file` only on
the command line, never in `NODE_OPTIONS`, so the child exits with code 9
before Next prints anything of its own. `next build` and `next start` spawn
the same way.

## The rule

- Put the variables in the environment of the process that starts Next, not
  in its Node flags. A small launcher that reads `KEY=VALUE` lines and
  `spawn`s the command with `{ env, stdio: 'inherit' }` works for `dev`,
  `build`, `start` and the Playwright run alike.
- `tsx --env-file` is fine for one-off scripts because they spawn nothing.
- Pick a port with `-p` and set `NEXT_PUBLIC_SERVER_URL` to match it; another
  worktree's server may already hold 3000.

## Generalisation

A tool that re-executes itself only keeps the parts of its invocation it
knows how to forward. Configuration that must reach the child goes in the
environment, which every child inherits.
