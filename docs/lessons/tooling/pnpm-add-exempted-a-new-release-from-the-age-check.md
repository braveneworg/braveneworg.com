<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# `pnpm add` exempted a new release from the release-age check

**Date:** 2026-11-26
**Category:** tooling

## What happened

Sentry was added with `pnpm add -E @sentry/nextjs@11.19.0`, the latest
version. The install succeeded and printed nothing alarming. Only
`git status`, before the first commit, showed that `pnpm-workspace.yaml` had
changed: pnpm had written fifteen entries under `minimumReleaseAgeExclude`,
one for each `@sentry/*` package of that version.

```yaml
minimumReleaseAgeExclude:
  - '@sentry/browser-utils@11.19.0'
  - '@sentry/nextjs@11.19.0'
  # … thirteen more
```

11.19.0 had been published that morning. pnpm 12 refuses a package younger
than its minimum release age (a day by default; `pnpm config get
minimumReleaseAge` answers `undefined` for the default), and instead of
failing the add, it exempted the packages from the rule. Committed, those
lines would have switched off the repository's guard against freshly
published, possibly hijacked versions for that whole dependency tree.

## Why

`pnpm add` and `pnpm audit --fix` both treat the release-age policy as
something to work around for the package you asked for. The exemption goes
into a file that looks like configuration, not into the lockfile, so it is
easy to commit with the dependency.

## The rule

- After any `pnpm add`, `pnpm update` or `pnpm audit --fix`, read
  `git diff pnpm-workspace.yaml`. A new `minimumReleaseAgeExclude` entry is
  never committed.
- Choose the newest version published more than a day ago
  (`npm view <pkg> time --json`). Reset `package.json`, `pnpm-lock.yaml` and
  `pnpm-workspace.yaml` first: a lockfile that already holds the younger
  version fails the policy check on the next add.

## Generalisation

A tool that meets a safety rule it cannot satisfy may weaken the rule rather
than fail. Read every file a command changed, not only the one you expected
it to change.

See also `pnpm-audit-fix-preauthorises-unpublished-versions.md`.
