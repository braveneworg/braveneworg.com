<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A backup followed the app's environment switch and copied the wrong store

**Date:** 2026-11-14
**Category:** tooling

## What happened

`pnpm backup:media` chose its Blob store the way the site does: it called
`blobToken()` from `src/lib/blob-token.ts`, which maps `VERCEL_ENV` to one
of three token names and reads an unset `VERCEL_ENV` as development. Run
from `.env`, it printed:

```
Backing up the development media store (from .env)
```

and archived the development store with `DEV_BLOB_READ_WRITE_TOKEN`. The
same `.env` names the live database, so `pnpm backup:db` beside it dumped
production. The owner had a database backup of the real site and a media
backup of a store that holds nothing worth keeping, and the README said of
the two archives that "the documents name the files and the files mean
nothing without the documents".

The owner's correction: the media scripts read `BLOB_PROD_READ_WRITE_TOKEN`
and `BLOB_PROD_STORE_ID` and act on the production store, restore included.

## Why

Reusing `blobToken()` looked like the single source of truth: one function
decides which store an environment uses. But that function answers the
site's question, "which store may this deployment write to?", and its
default is the safe one for a site: development. A backup asks a different
question, "which store would it hurt to lose?", and for that question
development is the wrong default. The reuse carried the default across with
it. Nothing failed: the run was green and the archive was whole, of the
wrong thing.

## The rule

- `backup:media` and `restore:media` act on the production store and no
  other. `productionBlobStore` in `scripts/backup/cli.ts` reads
  `BLOB_PROD_READ_WRITE_TOKEN`, ignores `VERCEL_ENV` and the development and
  preview tokens, and stops when the token is missing.
- The token must belong to the store `BLOB_PROD_STORE_ID` names. A token
  alone does not say which store it is; the id beside it does, and a token
  pasted from another store is refused before anything is listed or
  uploaded.
- Do not point the media scripts back at `blobToken()`. The site's selector
  and the backup's target are two decisions that happen to share token
  names.
- When a tool reuses an application helper, read the helper's default and
  ask whether that default is right for the tool, not only whether the
  mapping is.

## Generalisation

A backup that takes its target from the environment it runs in protects
whatever that environment happens to be, and a developer's machine is
development. A tool that exists to protect one thing names that thing
itself and refuses to run without it.
