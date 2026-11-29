<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A counter read then written gave two drafts one number

**Date:** 2026-11-22
**Category:** payload

## What happened

An invoice's number comes from a stored counter, so that a deleted draft
leaves a gap and no number is used twice. The first version kept the counter
in a global and moved it in a field hook:

```ts
const runs = await req.payload.findGlobal({ slug: 'document-numbers', overrideAccess: true, req });

await req.payload.updateGlobal({
  slug: 'document-numbers',
  data: { nextInvoice: next + 1 },
  overrideAccess: true,
  req,
});
```

Two saves in the same moment both read the same count. The number field has
a unique index, so the second save failed with a 400. That was seen when the
code was written and waved through: one owner writes invoices, so two drafts
are never saved at once.

The first run of the e2e spec saved five drafts at once, on five workers,
and five of its eleven tests failed on `expected 201, received 400`.

## Why

"Only one person does this" was a statement about how the feature would be
used, standing in for a property the code did not have. Nothing held it:
not the admin (two tabs), not the API, not a retry, and not the test suite,
which is the first thing to run the code concurrently and does so on every
push.

Reading and then writing through the Local API cannot be made safe from
inside a hook. Payload has no lock, and the two calls are two round trips.

## The rule

- A counter is moved and read back in one step of the database. Payload's
  MongoDB adapter passes `$inc` through `payload.db.updateOne`, and takes
  `options: { upsert: true }`, so the first number of a run creates its
  count:

  ```ts
  await req.payload.db.updateOne({
    collection: 'document-numbers',
    where: { run: { equals: kind } },
    data: { count: { $inc: 1 } },
    options: { upsert: true },
  });
  ```

  `updateOne` is a collection's, not a global's: the runs are a collection
  of two documents, with a unique index on `run`.

- The count is taken outside the save's transaction (no `req`). Inside it,
  two saves in one moment collide on the run's document and one is thrown
  out. Outside it, a save that fails later has spent its number. A gap is
  allowed; a number given twice is not. Say which of the two a counter may
  do before choosing where it counts.
- Prove it against a real database, from an empty one, with many saves at
  once: thirty documents in one `Promise.all` gave thirty numbers and no
  failure. A spec that mocks `updateOne` shows the call, not the property.
- `payload.db.*` goes below hooks and access. That is right for a counter
  nothing else may write, and wrong for anything an editor owns.

## Generalisation

A race that is "accepted" because of who uses the feature is a bug with a
schedule. If the code is only correct one caller at a time, either make the
database say so, or expect the first concurrent caller to be the test suite.
