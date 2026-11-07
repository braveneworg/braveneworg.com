# src/ — Architecture & TypeScript

Deeper rules: [`src/app/AGENTS.md`](app/AGENTS.md) (UI, forms, styling),
[`src/lib/AGENTS.md`](lib/AGENTS.md) (server layer). Lessons: load
`docs/lessons/react-nextjs/` before UI/bundling work.

## Architecture

> The server-layer paths named below — `src/lib/actions/`,
> `src/lib/repositories/`, `src/lib/services/`, `src/lib/validation/` — are
> created on first use. They are where this project expects that code to
> live.

- Server Components by default; `'use client'` only for interactive
  components. Mark server-only modules with `'server-only'`.
- Mutations → Server Actions (`src/lib/actions/`). Reads → Server Components
  calling repositories (below). Route handlers under `src/app/` exist only for
  non-content endpoints (preview, feeds); Payload owns `/api` for its own
  REST and GraphQL.
- Validate all external input (user input, API responses, Server Action args)
  with Zod (`src/lib/validation/`) before use.
- Every route handler and Server Action handles errors with `try`/`catch` and
  returns appropriate HTTP status codes.

## Content reads

- Server-side reads go through `src/lib/repositories` using Payload's Local
  API (`getPayload({ config })`); client components never fetch content.
- Repositories are `'server-only'`, return types from `src/payload-types.ts`,
  and are cached and tagged per collection or global from
  `src/lib/cache-tags.ts`. Collection hooks invalidate those tags; nothing
  else does.

## TypeScript

- No `any`, no non-null assertion (`!`) — define a narrower type or handle the
  null. Prefer specific types over `unknown` / `Record<string, unknown>`.
- Explicit types on function params and return values (always on exported
  components and hooks). `interface` for object shapes; discriminated unions
  for variants; `as const` over enums. Reuse existing types before adding new
  ones.
- Arrow functions over `function` (enforced by `func-style` +
  `prefer-arrow-callback`; App Router special files are exempted in config).
  Code needing `this` / `arguments` / `new` → use a `class` or restructure;
  never suppress.
- Named exports only — except App Router files that require a default export
  (`page`, `layout`, `loading`, `error`, `not-found`, `template`, `default`,
  `route`, `middleware`).
- Never suppress lint/type errors — no `oxlint-disable`, no `@ts-ignore` /
  `@ts-expect-error` / `@ts-nocheck`. Fix the code, or — only when a rule is
  genuinely inapplicable — scope it in `.oxlintrc.json`.
- Prefer destructuring everywhere, including function parameters. Implicit
  return for single-expression bodies; no parens around single params.
- Imports use path aliases — never `../../` traversal except adjacent files:
  `@/*`→`src/*`, `@/components/*`→`src/components/*`,
  `@/hooks/*`→`src/hooks/*`, `@/lib/*`→`src/lib/*`,
  `@/utils/*`→`src/lib/utils/*`, and `@payload-config`→`src/payload.config.ts`.

## Unit testing (Vitest)

- Spec files `.spec.ts(x)` adjacent to source. `describe`/`it`/`expect`/`vi`
  are globals — never import them from `vitest`. In server-only specs,
  `vi.mock('server-only', () => ({}))`.
- Mock external deps at the service-layer boundary. Test
  behavior and output, never implementation details. One condition per test —
  never `expect` inside a conditional.
- Deterministic and independent of network, time, and ordering. Remove
  orphaned tests when code is deleted, and orphaned code when tests are
  removed.
- Target 90–95% coverage (exclude config, types, interfaces, generated code);
  don't regress the `COVERAGE_METRICS.md` baseline.

## Naming

| Artifact         | Convention                        | Example                                   |
| ---------------- | --------------------------------- | ----------------------------------------- |
| Component file   | kebab-case                        | `user-profile.tsx`                        |
| Component export | PascalCase                        | `export function UserProfile`             |
| Page / API route | folder name                       | `/profile/page.tsx`, `/api/auth/route.ts` |
| Type / Interface | PascalCase, filename matches      | `User.ts`, `UserProfile.ts`               |
| Enum             | PascalCase, filename matches      | `UserRole.ts`                             |
| Hook / Context   | `use` prefix, filename matches    | `useAuth.ts`                              |
| Service          | PascalCase + `Service`            | `UserService.ts`                          |
| Util             | camelCase export, kebab-case file | `format-date.ts`                          |
