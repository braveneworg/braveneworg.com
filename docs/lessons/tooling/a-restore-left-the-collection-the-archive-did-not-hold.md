<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A restore left the collection the archive did not hold

**Date:** 2026-11-23
**Category:** tooling

## What happened

`pnpm restore:db` runs `mongorestore --drop`. The README said of it "The
database restore drops every collection in the target first", the script's
refusal said "Restoring drops every collection there first", and the comment
on the arguments said `--drop` is there "so the target ends up matching the
archive".

The site had since gained five collections (waitlist entries, quote
requests, invoices, estimates, the number counter), and the question was
whether the backup scripts needed to change for them. A rehearsal on a
throwaway database answered it: back up, delete an invoice, move the
counter, empty the posts, drop a unique index, add a collection, restore,
and compare every collection's count, content hash and indexes with a
snapshot from before.

```
11a12
> made-after-the-backup count=1 hash=95451c757f63 indexes=[_id_]
```

Everything the archive held came back exactly, indexes included. The
collection made after the backup was still there.

## Why

`mongorestore --drop` drops each collection it is about to restore, and
nothing else. The three sentences were written from the flag's name. They
were true of every rehearsal until then, because a backup and a restore
minutes apart hold the same collections. They stop being true the day an
archive is older than a collection, which is the day a real restore is most
likely: the owner's older archives now predate five collections.

A restore of one of those puts the older content back and leaves today's
invoices and their counter beside it. Nothing is lost that way, and nothing
says so either.

## The rule

- The scripts needed no change for the new collections: `mongodump` takes
  the whole database the connection string names, so a new collection is in
  the next archive without a line of code. Do not add a list of collections
  to the backup; a list is something to forget.
- The words now say what happens: the comment in `mongo-tools.ts`, the
  refusal and the progress line in `restore-db.ts`, and the README's
  "Rehearse the restore". To end with exactly what an archive holds, restore
  into an empty database.
- A rehearsal that is to show what a restore does changes the target in
  every way a real loss could before restoring: a deleted document, a changed
  one, an emptied collection, a dropped index and a collection the archive
  never saw. A backup restored into the database it was just taken from
  shows only that the tools run.
- Compare by snapshot, not by eye: one line a collection with its count, a
  hash of its documents sorted by `_id`, and its index names, taken before
  the backup and after the restore, then `diff`.

## Generalisation

A flag's name says what it was meant for, not where it stops. Before a
sentence about a destructive tool goes into a README, make the tool do the
thing to something that can be lost, in the case the sentence does not
mention.
