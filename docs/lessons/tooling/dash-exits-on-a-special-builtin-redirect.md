<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# dash exits when a special builtin's redirection fails

**Date:** 2026-11-07
**Category:** tooling

## What happened

`scripts/pre-push-hook.spec.ts` passed on every Mac and failed on GitHub's
`ubuntu-latest` runner:

```
AssertionError: expected { code: 2, pnpm: [] } to deeply equal { code: +0, pnpm: [ …(4) ] }
```

Only one case was reported, so it looked like a quirk of that case. It was not:
in a Linux container every test in the file failed with exit 2. CI runs vitest
with `bail: 1` and shuffles tests within a file, so the first test to fail was
the only one reported; the others were cancelled and listed with `·`, not `✓`.

The hook's stderr and log were both empty. It had died before writing a line.

## Why

The hook probed for a terminal like this:

```sh
if [ -e /dev/tty ] && { : >>/dev/tty; } 2>/dev/null; then
```

`:` is a POSIX special builtin, and POSIX lets a non-interactive shell exit when
a special builtin's redirection fails. The two `/bin/sh`s in play disagree:

| `/bin/sh`                  | `{ : >>/dev/tty; }` with no terminal         |
| -------------------------- | -------------------------------------------- |
| macOS (bash in POSIX mode) | false; the `if` takes its `else`             |
| Debian, Ubuntu, CI (dash)  | the shell exits 2, inside the `if`, silently |

With no controlling terminal, as under CI, a GUI git client or the specs'
detached child, opening `/dev/tty` fails, so on Linux every such push died. The
`2>/dev/null` hid dash's message, the output was already redirected to the log,
and the EXIT trap was not set yet, so nothing reported the failure.

## The rule

- **Never let a special builtin's redirection decide a condition.** Put the
  probe in a subshell, `( : >>/dev/tty )`, so only the subshell can exit. The
  special builtins are `:`, `.`, `break`, `continue`, `eval`, `exec`, `exit`,
  `export`, `readonly`, `return`, `set`, `shift`, `times`, `trap` and `unset`.
- **Install the EXIT trap before anything that can fail.** The pre-push trap now
  comes before the probe, so a death there reports its stage on stderr.
- **Hook specs run under `dash` as well as `sh`.** `runHook` takes a `shell`
  option, and the pre-push spec runs the full gate under both. macOS ships
  `/bin/dash`, so a Mac catches this before CI does.
- **Read `·` in a bailed run as "not run".** Before concluding that one case
  fails and its siblings pass, run the file with `--bail=0`, or on Linux.

## Generalisation

`sh` names a family of shells, not one. A hook tested only on the shell the
developer happens to have is tested on one member of it, and the gaps between
members sit in POSIX's "may" clauses, which fail silently.
