<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Coverage Metrics

Tracks test coverage for this project.

## Current Coverage Summary

| Metric     | Coverage |
| ---------- | -------- |
| Statements | 100.00%  |
| Branches   | 100.00%  |
| Functions  | 100.00%  |
| Lines      | 100.00%  |

**Last Updated:** 2026-08-16

> This table is the regression baseline — `scripts/check-coverage-regression.ts`
> parses it, and `refreshMetricsContent` rewrites these four percentages plus the
> date. Both are anchored to this section: they read and write only the text
> between the `## Current Coverage Summary` heading and the next `##` heading, so
> a table of the same `| Metric | NN% |` shape elsewhere in the file is out of
> scope for both. Keep the heading and the `**Last Updated:**` line where they
> are — moving either out of this section breaks the anchor, and the gate throws
> rather than guessing.

---

## What is measured

`vitest.config.ts` sets `coverage.include` to `src/**/*.{ts,tsx}` with the
checkout's own root written in front (`coverageInclude`). Vitest matches the
glob anywhere in a file's absolute path, so the bare glob also counted every
file of a checkout whose path holds a directory ending in `src`. **Do not remove
it.** Without `include`, the v8 provider reports only files that a test happened
to load, so an untested module is absent from the report rather than scored 0% —
and every threshold below becomes unfailable. That was the case until this was
added: the report contained 3 files, showed 100%, and could not fail.

Currently measured: 149 files under `src/app/`, `src/blocks/`, `src/collections/`, `src/components/`, `src/emails/`, `src/globals/`, `src/lib/`, `src/proxy.ts` and `src/seed/` — 944 statements, 886 lines, 316 functions, 415 branches. `vitest.config.spec.ts` pins the exact file list.

Excluded, with reasons:

- **`src/components/ui/**`** — design-system primitives, one presentational element each. Every one has a spec
  regardless; add real logic to one and carve it out of that glob.
- **`src/app/(payload)/**`, `src/payload.config.ts`, `src/payload-types.ts`** — Payload's generated admin and API
  routes, the config they are built from, and the generated types. Written as `src/app/[(]payload[)]/**` in
  `vitest.config.ts`, because picomatch reads bare parentheses as a regex group.
- **`src/app/(frontend)/layout.tsx`** — root layout; `next/font/google` calls are build-time transforms that neither
  test environment can execute.
- **`src/app/(frontend)/**/opengraph-image.tsx`, `src/lib/seo/og-image.tsx`** — Open Graph image routes and the helper
  that draws them; `next/og` renders with Satori and resvg (WebAssembly), which neither test environment loads. The
  card they draw (`src/lib/seo/og-card.tsx`) and the repositories they read are measured.
- **`scripts/**`** — repo tooling, not shipped app code. `check-coverage-regression.ts`
  has its own spec regardless.
- Config files, `.d.ts` declarations, `types/**`, `setupTests.ts`, CSS, build
  output, and the spec files themselves.

---

## Coverage Targets

- **Minimum:** 95% on every metric, enforced by `coverage.thresholds` in
  `vitest.config.ts`.
- **Ideal:** 100% on all measured files.

### Regression policy

`pnpm run test:coverage:check` compares the run against the baseline table above:

- **Tolerance:** a drop of up to **2%** on any metric is permitted.
- **Floor:** the result must still sit above the 95% threshold.

Both conditions apply, so whichever binds first governs — the effective floor is
`max(baseline - 2, 95)`, and it moves with the baseline. At a baseline of 100% the
tolerance binds and the floor is **98%**; at a baseline of 96% the 95% threshold
binds instead.

- ✅ 100% → 98.5% (within tolerance, above threshold)
- ❌ 100% → 97.5% (exceeds the 2% tolerance)
- ❌ 96% → 94.5% (within tolerance, but below the 95% threshold)

When a drop breaches both bounds the threshold is the one reported, so
`97% → 94.5%` fails as "below threshold of 95%" even though it also exceeds the
tolerance. Each bullet above is a test case in `scripts/coverage-gate.spec.ts`.

Note this file is the baseline for a **delta** check only: a metric at or above
its baseline passes here however low the baseline is. The absolute floor is
`coverage.thresholds` in `vitest.config.ts`, enforced by Vitest itself, which
runs first in `pnpm run test:coverage:check`.

---

## Coverage History

| Date       | Statements | Branches | Functions | Lines   | Notes                                              |
| ---------- | ---------- | -------- | --------- | ------- | -------------------------------------------------- |
| 2026-08-16 | 100.00%    | 100.00%  | 100.00%   | 100.00% | `coverage.include` added; `use-mobile.ts` spec'd   |
| 2026-08-16 | 100.00%    | 100.00%  | 100.00%   | 100.00% | Initial baseline (only 3 test-loaded files scored) |

---

## How to update

```bash
pnpm run test:coverage        # writes coverage/ and prints the summary
pnpm run test:coverage:check  # compares against the baseline above
```

`check-coverage-regression.ts` rewrites the summary table and the date for you;
add a Coverage History row by hand when the number moves for a reason worth
recording.
