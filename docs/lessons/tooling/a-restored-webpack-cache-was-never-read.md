<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A restored webpack cache was never read

**Date:** 2026-11-19
**Category:** tooling

## What happened

CI was given webpack's cache: restore `.next/cache/webpack` before the
build, save it after a build on `main`. Only that directory, on purpose; the
rest of `.next/cache` is fetched data and optimised images. A local test
said the compile went from 18 s to 7 s, and it was a careful one: every
source file's timestamp was changed first, as a fresh checkout has them.

On a runner the cache was restored in four seconds and the compile took
60 s (run 44526557026, second attempt). A cold one takes 47 to 79 s there.
The step was green, the log said `Cache restored from key`, and the build
was no faster.

## Why

Next builds the version of webpack's cache from a list of settings
(`configVars` in `node_modules/next/dist/build/webpack-config.js`), and one
of them is `serverReferenceHashSalt`: the key that encrypts what a server
action closes over. Next makes a new key for every build unless it finds
the last one in `.next/cache/.rscinfo`, or is handed one in
`NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`
(`node_modules/next/dist/server/app-render/encryption-utils-server.js`).

The workflow restored webpack's directory and not that file. Every build
therefore had a new key, a new cache version, and a cache on disk written
under another one. The local test kept the whole `.next/cache`, key file
included, so it never met the case CI was in.

Moving the key file aside locally reproduced it at once: 18 s, with the
cache present.

This is the lesson of
[`a-cached-stylesheet-kept-the-last-deployments-font-urls.md`](../react-nextjs/a-cached-stylesheet-kept-the-last-deployments-font-urls.md)
from the other side. There a value was missing from the cache's key and a
stale entry was used. Here a value in the key changed on every build and no
entry was ever used.

## The rule

- The `e2e` job sets `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` to a fixed
  placeholder (32 zero bytes, for the throwaway server e2e runs against).
  `scripts/ci-workflow.spec.ts` pins it, with the reason. Do not remove it
  as an unused variable: without it the cache steps do nothing.
- With it, on a runner: compile 47 s cold, 15 s from a restored cache; the
  Build step 73 s and 40 s (run 44530480775, both attempts).
- A build cache is proved by the build's own timing line
  (`Compiled … in`), read on the machine that restores it, never by the
  restore step's "restored" message.
- A local test of a cache restores what CI restores and nothing more: move
  everything else out of the cache directory first.

## Generalisation

"The cache was restored" and "the cache was used" are two facts, and only
the second one saves time. A cache that is keyed on something which changes
every run fails in the quietest way there is: every step succeeds.
