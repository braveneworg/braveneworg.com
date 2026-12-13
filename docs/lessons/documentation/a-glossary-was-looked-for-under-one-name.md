<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A glossary was looked for under one name and reported missing

**Date:** 2026-12-13
**Category:** documentation

## What happened

An architecture review was told to read the domain glossary in
`GLOSSARY.md`. `ls GLOSSARY.md` found no file, and the review told the owner
"there is no `GLOSSARY.md` yet" and offered to create one. The owner asked
for it.

The repository had a glossary all along: `CONTEXT.md`, 402 lines in the same
format, named in about twenty code comments and in
`src/lib/services/AGENTS.md`. It was found only when the services guide was
read for the work that followed. A second glossary beside it was one command
away.

## Why

The check asked whether a file of one name existed, and the answer was read
as an answer to a different question: whether the repository had a glossary.
The name came from the tool's instructions, not from this repository, which
had taken the name an earlier version of the same tool used.

## The rule

- Before saying a document does not exist, look for what it would hold, not
  for its name: `grep -ril glossary --include=*.md .` and a read of the
  root's file list would both have found it.
- Before creating a root document, read the root `AGENTS.md` and the nested
  guide of the area in hand. A document the guides name is the one to edit.
- The glossary is `GLOSSARY.md` since 2026-12-13. Lessons written before
  then call it `CONTEXT.md`.

## Generalisation

"Not found under this name" and "does not exist" are different findings.
Only the second one justifies creating the thing.
