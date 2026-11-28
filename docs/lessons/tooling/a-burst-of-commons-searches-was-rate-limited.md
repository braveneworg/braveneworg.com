<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A burst of Commons searches was rate-limited

**Date:** 2026-11-19
**Category:** tooling

## What happened

The six town pages needed two photographs each, under a licence that allows
a business to use them. A script asked the Wikimedia Commons API for
candidates: five searches for each town, then a thumbnail of every hit, one
request after another with half a second between them.

The first town and a half came back. Every request after that answered
`HTTP Error 429: Too Many Requests`, and the script, which caught the error
and moved on, printed four towns with no candidates at all.

## Why

Commons limits how fast one client may ask. Thirty searches and a hundred
thumbnails in a couple of minutes is over that limit, and once a client is
over it every request is refused until it has been quiet for a while. A
script that swallows the refusal turns it into an empty result, which reads
as "there are no photographs of Durham".

## The rule

- Pace a script that reads Commons: four seconds between searches, a second
  and a half between thumbnails, and on a 429 wait and try again (25 seconds,
  then longer) instead of moving on.
- Search by category before free text: `deepcategory:"Cary, North Carolina"
downtown` finds photographs of the town, where `downtown Cary North
Carolina` also finds a soccer stadium and a monster truck.
- Read the licence from the API (`extmetadata.LicenseShortName`), keep only
  CC0, public domain, CC BY and CC BY-SA, and record the author, the licence,
  the licence's address and the file's page for each photograph kept. They
  go into the `credit` group of the Media document (`src/seed/media.ts`),
  and the town page prints them under the photograph.
- Look at every candidate before choosing one. A file's name says what the
  uploader called it, not what the photograph shows.

## Generalisation

An empty answer from a service that can refuse is two different answers.
Before reading "nothing found" as a fact, check that the request was
answered at all.
