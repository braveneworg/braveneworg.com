<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# .husky/ — Git hooks and the staged gate

Read with the root [`AGENTS.md`](../AGENTS.md). Load
`docs/lessons/tooling/` before changing a hook or `lint-staged.config.mjs`.

## The hooks

- **pre-commit** blocks `main`, runs gitleaks, lint-staged, and
  `vitest --changed`; **pre-push** requires up-to-date with `origin/main`,
  rejects WIP/`fixup!` commits, then runs the full gate —
  `pnpm run typecheck`, `lint`, `format:check`, and `test:coverage:check`;
  **commit-msg** runs commitlint; **post-merge** reinstalls deps when the
  lockfile moved.
- pre-push judges a push by the ref lines git sends it, not by proxies. The
  gate runs for every push that carries commits — there is no "nothing
  relevant changed" shortcut, because no file type is provably inert. `main`
  is protected by the remote ref name as well as by the checked-out branch,
  and a delete-only push is exempt from everything except that protection.
  See `docs/lessons/tooling/pre-push-judged-the-push-by-proxies.md`.
- Shared hook machinery lives in `.husky/lib.sh`, sourced by all four hooks.
  Add a gate with `run_gate <label> <remedy> <cmd…>` rather than a fresh
  `if ! …; then echo; exit 1; fi` block, and give any multi-outcome helper
  named tokens instead of exit codes.
  See `docs/lessons/tooling/shell-helpers-answer-in-tokens.md`.

## The staged gate

- lint-staged is configured in `lint-staged.config.mjs`, **not** in
  `package.json` — the TypeScript entry has to be a function
  (`() => 'pnpm run typecheck'`), which JSON cannot express. lint-staged
  appends staged filenames to every string command, and passing input files
  to `tsc` on the CLI makes it ignore `tsconfig.json` and compile with
  default options. The function form is lint-staged's documented escape
  hatch; keep it. `tsc-files` used to fill this role and was removed — under
  pnpm's isolated store it never spawned a compiler and exited 0 on
  everything.
  See `docs/lessons/tooling/tsc-files-silently-passes-under-pnpm.md`.
- The staged gate covers exactly what `lint-staged.config.mjs` globs. New
  directories of code need an entry, or they are committed unlinted while the
  hook still reports success.
  See `docs/lessons/tooling/lint-staged-globs-decide-the-staged-gate.md`.

## Testing the hooks

- The four hook specs run their tests at the same time
  (`describe.concurrent`). A hook test takes its repository pair from
  `hookTest` (`scripts/husky-test-utils.ts`) and `expect` from the same
  argument, never from a `let` shared across tests.
  See `docs/lessons/testing/a-vitest-fixture-tripped-two-lint-rules.md`.
