<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Connecting to a database builds its indexes

**Date:** 2026-11-22
**Category:** payload

## What happened

A branch added a collection, and before its pull request the seed was to be
compared with the live site: a read, nothing more. The usual way is a
throwaway script that calls `getPayload` with the checkout's config and
`find`s every document.

Reading the adapter before running it showed the read would have written.
`@payloadcms/db-mongodb` connects with `autoIndex: true`, and Mongoose
creates a model's collection and builds its indexes when the connection
opens. With the branch's config, that is the new collection, made in the
live database by a script that only meant to look.

## Why

Payload's Local API has no read-only mode. What the connection does on
opening is decided by the config it is given, and a branch's config is ahead
of the database it is pointed at.

## The rule

- To compare the seed with the live site, ask the live site's public API
  first: `/api/<collection>?limit=200&depth=0` and `/api/globals/<slug>`
  answer every published document with no credentials and no connection.
  Drafts and the collections closed to the public are not in it; say so
  when reporting the comparison.
- If a script must open a database it should not change, hand the adapter
  `connectOptions: { autoIndex: false, autoCreate: false }`, and prove it
  on an empty local database first: connect, then list the collections.
  The list must be empty.
- Never point a branch's config at the live database to "only read".
