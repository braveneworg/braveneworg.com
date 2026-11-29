<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A lesson link in AGENTS.md stays on one line with its "See"

**Date:** 2026-11-07
**Category:** tooling

## What happened

Twice in one day a new AGENTS.md bullet ended like this:

```markdown
colour and drops it. See
`docs/lessons/tooling/tailwind-merge-reads-a-custom-text-size-as-a-colour.md`.
```

`scripts/init-from-template.spec.ts` failed both times:

```
stripLessonLinks against the real documents
  × leaves no dangling connector in AGENTS.md
```

The first time it was caught by the coverage gate before the commit; the
second time the commit landed, because the pre-commit hook runs
`vitest --changed`, which follows imports, and nothing imports AGENTS.md.

## Why

`init-from-template` turns this repository into a fresh project. It deletes
`docs/lessons/`, which records this repository's history, and strips every
reference to it from AGENTS.md, README.md and `lint-staged.config.mjs`. The
stripper removes the line that holds the path. When "See" sits on the line
before, it survives as a dangling word, and the spec runs the stripper against
the real documents to catch exactly that.

## The rule

- In AGENTS.md, README.md and `lint-staged.config.mjs`, write a lesson
  reference as one line: ``See `docs/lessons/<category>/<file>.md`.`` Break
  the sentence before "See", never after it.
- A code comment elsewhere (such as `next.config.ts`) is not stripped, so it
  should not name a lesson path at all; point at the AGENTS.md section
  instead.
- After editing any of those three files, run
  `pnpm exec vitest run scripts/init-from-template.spec.ts`. The staged gate
  will not run it for you.

## Generalisation

A spec that guards a document is only as close as the trigger that runs it.
When a hook selects tests by import graph, documents have no graph, so the
check has to be a habit.

## Retired (2026-11-29)

The repository is the site itself now, not a template:
`scripts/init-from-template.ts` and its spec were removed. Nothing strips
lesson links any more, so nothing fails when "See" sits on the line before a
path, and the spec this lesson says to run does not exist. The rule above no
longer holds.
