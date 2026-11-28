<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A local seed put production's photographs on a laptop

**Date:** 2026-11-19
**Category:** payload

## What happened

The town pages gained twelve photographs, seeded from `src/seed/media/`. The
hand-off said "re-seed production after the deploy". The owner ran
`pnpm seed` in the main checkout, before the deploy.

The seed reported `media: 19` and exited clean. The live database then held
twelve new Media documents named `raleigh-skyline-2.webp` and the like, each
with a URL in the production Blob store, and every one of those URLs
answered 404. The files were in the checkout's `media/` folder.

## Why

Three facts met, and the hand-off named none of them.

- The checkout's `.env` names the live database, so `pnpm seed` there writes
  to production whenever it runs.
- Uploads go to the Blob store of the environment's token
  (`src/lib/blob-token.ts`), chosen by `VERCEL_ENV`. A shell has no
  `VERCEL_ENV`, so the seed used the development token or, with none, the
  disk. The document is written either way, and the live site builds its URL
  from the production store, where the file never arrived.
- Earlier that session, throwaway seeds for a rendered check had left
  `raleigh-skyline.webp` and `raleigh-skyline-1.webp` in `media/`. Payload
  will not overwrite a file on disk, so it named the new upload `-2`. The
  seed finds media by file name, so the next run would not have found these
  and would have uploaded twelve more.

## And then the repair uploaded one file of twelve

The twelve documents were deleted and the seed run again with
`VERCEL_ENV=production`, so the uploads would go to the production store.
It reported `media: 19` again. The store held the first photograph and its
four sizes, and nothing of the other eleven.

`run.ts` handed one object, `const context = { disableRevalidate: true }`,
to every call. Payload gives a call's `context` to its hooks as it is (for a
Local API call it is the very object, not a copy), and the Blob storage
plugin keeps the file it is uploading on it
(`context._payloadCloudStorage`, written only when it is not already
there). After the first upload the object still carried that upload's
state, and no later file was sent. On disk the plugin is off, so every
throwaway seed had passed; the seed had never before uploaded two files
with Blob storage on.

## The rule

- The seed makes a new context for every call (`seedContext()` in
  `src/seed/run.ts`), never one shared object; `run.spec.ts` holds it. The
  same goes for any script that makes more than one Local API call.

- A hand-off that says "re-seed production" says how: from where, with
  `VERCEL_ENV=production` so uploads reach the production store, and after
  the deploy when the seed needs code the live site does not have yet.
- After a seed that uploads, ask the live site for each new file
  (`/api/media?where[filename][contains]=…`, then a `HEAD` of its `url`). A
  clean exit says the documents were written, not that the files are served.
- A rendered check that seeds a throwaway database does it where its
  uploads cannot land in the checkout's `media/`, or removes what it wrote
  before handing back. Leftover files there rename the next real upload.

- Seed production with `VERCEL_ENV=production pnpm seed` (README, "Seeding
  the live database").

## Generalisation

A command that is safe against a throwaway database is the same command
against production; what differs is the environment around it. When handing
someone a command to run, hand them the environment it was tested in and
the one it is meant for. And an object passed into someone else's code is
theirs to write on: pass a new one unless sharing is the point.
