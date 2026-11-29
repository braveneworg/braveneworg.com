<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A grep over a list of config files swept in `.npmrc`

**Date:** 2026-11-19
**Category:** tooling

## What happened

The task was a `stripe:listen` script in `package.json`. To learn whether
pnpm was allowed to run the Stripe CLI's build script, one command searched
two files at once:

```
grep -n -i "stripe\|allowBuilds" pnpm-workspace.yaml .npmrc
```

The harness refused it. `.npmrc` is on the list in hard constraint 1: it is
where a registry auth token lives. A second grep piped behind the first, to
drop lines that looked like a token, changed nothing: the read had already
happened by then.

The answer was in `pnpm-workspace.yaml` alone (`allowBuilds`), and the
commit that added the CLI said so in its message.

## Why

The file was named for what it usually holds (pnpm settings), not checked
against what it may hold. A filter on the output is the same promise as "the
script only prints a summary": it is about what comes out, and the rule is
about the read.

## The rule

- Before a command names a dotfile, read the list in hard constraint 1.
  `.npmrc` is on it whatever the question is.
- pnpm's settings for this repository are in `pnpm-workspace.yaml`. Look
  there, and in the message of the commit that changed the setting
  (`git log -S'<name>' -- package.json`), never in `.npmrc`.
- Search one file per question. A second path added "in case" is a read
  nobody decided to make.

## Generalisation

A file is secret-bearing by what it can contain, not by what it is expected
to contain today. See also
[a-script-that-summarises-an-env-file-still-reads-it.md](a-script-that-summarises-an-env-file-still-reads-it.md).
