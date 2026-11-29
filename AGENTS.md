<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Agent & Contributor Guidelines

Last updated: 2026-11-28

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

Single source of truth for how to work in this repository — for humans and for
every AI coding agent. Tool-specific files (e.g. `CLAUDE.md`) defer to this
document. Directory-specific rules live in nested `AGENTS.md` files and
hard-won lessons in `docs/lessons/` — load both on demand as described below;
never preload everything.

## How to work

- Every edit happens in a worktree branched off freshly-fetched `origin/main`
  (`.claude/worktrees/<type>-<name>`, branch renamed to `<type>/<name>`) —
  never in the main checkout. Fetch with `git fetch origin`, never
  `git fetch origin main`, which can leave `origin/main` where it was.
  See `docs/lessons/git-workflow/fetching-one-branch-left-origin-main-stale.md`.
- TDD is non-negotiable: write the test first, watch it fail, then implement.
  Every feature and bug fix ships with tests.
- Quality over speed. These guidelines are binding — when code can't comply,
  say so rather than silently working around them.
- Reuse before you create — search for an existing component, type, field, or
  util before adding one. Server Components, Server Actions for mutations, and
  named exports are the default posture.
- Gate before committing — all four must pass:
  `pnpm run typecheck && pnpm run test:run && pnpm run lint && pnpm run format`.

## Hard constraints

1. **Secrets and `.env*`** — never read, print, copy, decrypt, or pipe the
   contents of `.env*`, `.envrc`, `*.pem`, `*.key`, `id_*`, `.aws/credentials`,
   `.npmrc`, `~/.config/gh/hosts.yml`, or any secret-bearing file — with any
   tool, even piped through `head`/`wc` or redirected; running the command
   captures the value regardless. Never quote or log any value from them, even
   partially; never run `git diff`/`show`/`log -p`/`grep` on paths that may
   contain secrets without confirming the path is safe. Treat all `.env*` as
   production secrets (gitignored / "dev only" does not make them safe);
   refuse pasted `.env` content. Redact to `***` any env var matching
   `*_URL`, `*SECRET*`, `*TOKEN*`, `*KEY*`, `*PASSWORD*`, `*PASSWD*`,
   `*CREDENTIAL*`, `*DSN*`, `*CONNECTION*` before it could appear in output.
   If a task "needs" a secret value, ask for a placeholder. If a secret (even
   partial) appears in any output or input: stop, tell the user it must be
   rotated, do not repeat it, and wait.

   The one exception is `.env.example`: it may be read and written, and it
   holds placeholder values only — never a real value, never one copied
   from another `.env*` file.

## Keeping these guides short

- No `AGENTS.md`, root or nested, may grow past 200 lines
  (`MAX_AGENTS_LINES`). `scripts/agents-md.spec.ts` fails when one does, and
  when a guide on disk is missing from `AGENTS_DOCUMENTS`
  (`scripts/init-from-template.ts`), which strips its lesson links from a
  generated project.
- Before an edit would take a guide past 200 lines, tighten it (merge
  repeated rules, point at the code or a lesson instead of restating it) or
  move a section to the `AGENTS.md` of the directory that owns that code,
  itself held to 200 lines. A new guide gets a `CLAUDE.md` beside it holding
  `@AGENTS.md`, a row in the table below and an entry in `AGENTS_DOCUMENTS`.
- When an addition cannot fit under 200 lines anywhere, ask the owner what
  to do. Never drop the addition, ignore it or break the limit.

## Directory guides (load on demand)

Before working under a directory, read its `AGENTS.md`. A feature's rules
live with the code that owns it and hold wherever the feature reaches.

| File                                                               | Covers                                                                                       |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| [`src/AGENTS.md`](src/AGENTS.md)                                   | Architecture, TypeScript rules, data fetching, unit testing, naming                          |
| [`src/app/AGENTS.md`](src/app/AGENTS.md)                           | Components, forms, styling, accessibility and performance budgets, the fold                  |
| [`src/components/AGENTS.md`](src/components/AGENTS.md)             | Design system: the boards, orange, the legal name, links, the quote band, blocks             |
| [`src/lib/AGENTS.md`](src/lib/AGENTS.md)                           | Server Actions, logging, lead forms, quote requests, CSP, indexing, Google Analytics, Sentry |
| [`src/lib/repositories/AGENTS.md`](src/lib/repositories/AGENTS.md) | Content reads, cache tags, routed collections, price tokens                                  |
| [`src/lib/services/AGENTS.md`](src/lib/services/AGENTS.md)         | The Stripe audit fee, audit capacity, invoices and estimates                                 |
| [`src/collections/AGENTS.md`](src/collections/AGENTS.md)           | Payload setup, generated files, client hints, Payload email, the login challenge             |
| [`src/seed/AGENTS.md`](src/seed/AGENTS.md)                         | The seed, the owner's copy, rich text links, town pages                                      |
| [`.husky/AGENTS.md`](.husky/AGENTS.md)                             | Git hooks, pre-push, `lib.sh`, lint-staged, the hook specs                                   |
| [`.github/AGENTS.md`](.github/AGENTS.md)                           | CI jobs, the webpack cache, flaky e2e, deployment                                            |

## Lessons (load on demand)

Hard-won, repo-specific lessons live in `docs/lessons/<category>/` — one file
per lesson. Never preload them all. Before starting work that matches a
category, read every file in that category's directory, recursing into any
subdirectories:

| Category         | Load before                                      |
| ---------------- | ------------------------------------------------ |
| `documentation/` | setup docs, steps for a third-party dashboard    |
| `git-workflow/`  | branching, committing, pushing, PRs, code review |
| `payload/`       | Payload config, auth, admin, uploads             |
| `react-nextjs/`  | UI components, dynamic imports, bundling         |
| `testing/`       | writing or debugging unit tests, vitest mocks    |
| `tooling/`       | shell-heavy work, lint config, stress-repro runs |
| `validation/`    | Zod schemas, validating external input           |

When corrected — or when you catch your own mistake — add the lesson as a new
file in the matching category (create a new category directory if none fits)
before continuing, so it never happens again.

## Stack

Versions track `package.json` — update this block when they change.

- TypeScript 7 (strict), Node 24 and pnpm 12 — both pinned in `mise.toml`,
  never global; `mise install` provides them. `pnpm exec` for CLI tools
  (`tsx`, `oxlint`, `vitest`, …). `packageManager` and `engines.node` in
  `package.json` must match `mise.toml`; `scripts/toolchain-pins.spec.ts`
  fails when they drift. There is no `.nvmrc`.
- Next.js 16 (App Router, Turbopack dev, webpack build), React 19. The
  `webpack` hook in `next.config.ts` keys webpack's cache on disk on the
  deployment id (`src/lib/webpack-deployment-cache.ts`); without it a
  deployment ships the previous one's stylesheet and every font is fetched
  twice. Keep it.
  See `docs/lessons/react-nextjs/a-cached-stylesheet-kept-the-last-deployments-font-urls.md`.
- Payload CMS 3.94 (not v4, never `create-payload-app`) runs inside this
  Next app: admin at `/admin`, REST and GraphQL under `/api`, MongoDB. Its
  setup and generated files are in `src/collections/AGENTS.md`.
- Tailwind v4 with the Blueprint tokens in `src/app/globals.css`,
  lucide-react, RHF 7 + Zod 4 (`@hookform/resolvers`); Vitest 4. No
  component library — the primitives in `src/components/ui/` are written
  here. shadcn/ui, Radix and TanStack Query were removed; do not re-add them,
  and never run the `shadcn` CLI.
- oxlint 1 (`.oxlintrc.json`), not ESLint — typescript-eslint hard-throws on
  TypeScript 7, so the whole ESLint stack is incompatible with this repo's
  compiler. oxlint parses TS natively in Rust and has no `typescript` peer.
  See `docs/lessons/tooling/typescript-7-has-no-js-compiler-api.md`.
  `eslint-plugin-security`, `eslint-plugin-better-tailwindcss`, and
  `eslint-plugin-simple-import-sort` still run, loaded through oxlint's
  `jsPlugins` bridge. **`jsPlugins` is alpha and not subject to semver** —
  this is an accepted, deliberate risk. If an oxlint bump makes those rule
  sets vanish, that is the cause; pin oxlint rather than deleting the rules.
- Lint rules beyond the defaults (import order, arrow functions) are in
  `src/AGENTS.md`, "TypeScript", and hold in `scripts/` and `e2e/` too.
- `PageProps` / `LayoutProps` / `RouteContext` are Next-generated globals, not
  imports. They only exist after `next dev`, `next build`, or `next typegen`,
  which is why `typecheck` runs typegen first — and why lint-staged's staged
  gate calls `pnpm run typecheck` rather than `tsc` directly. A fresh clone
  therefore needs no manual typegen before its first commit.
- lint-staged is configured in `lint-staged.config.mjs`, not in
  `package.json`, and its TypeScript entry stays a function
  (`.husky/AGENTS.md`, "The staged gate").

## Commands

```bash
pnpm run dev                  # Dev server (Turbopack)
pnpm run build                # Production build (webpack)
pnpm run test:run             # Unit tests once (test = watch mode)
pnpm run typegen              # Generate .next/types (PageProps, LayoutProps, …)
pnpm run typecheck            # next typegen && tsc --noEmit
pnpm run lint                 # oxlint check + auto-fix (--max-warnings 0)
pnpm run format               # Prettier write (format:check = no write)
```

## Commits & git hooks

- Conventional Commits, enforced by commitlint: header ≤50 chars INCLUDING the
  `type(scope): ` prefix and gitmoji (counts as 2); body/footer lines ≤72.
  Format `type(scope): <gitmoji> subject` — `feat: ✨`, `fix: 🐛`,
  `refactor: ♻️`, `perf: ⚡`, `docs: 📝`, `test: ✅`, `chore: 🔧`, `style: 🎨`.
  The type drives the automated version bump + `CHANGELOG.md` — pick it
  accurately.
- Never commit or push to `main`; never bypass hooks with `--no-verify`; never
  add AI attribution / `Co-authored-by` lines. Atomic commits when working
  autonomously.
- Husky runs pre-commit, pre-push (the full gate), commit-msg and post-merge
  (`.husky/AGENTS.md`). CI is `gates`, `e2e` and `verify`, the one required
  check (`.github/AGENTS.md`).

## Conventions

- Secure defaults always (CORS, cookie flags, rate limits); least privilege;
  validate and sanitize all external input. Config and secrets in env vars —
  never hardcoded. Auth cookies are `httpOnly`/`secure`/`sameSite`; web
  storage only for non-sensitive client state.
- Dependencies: reuse an existing one before adding (check `package.json`);
  weigh bundle size, maintenance, security, and MPL-2.0 compatibility.
- Code is MPL 2.0, the site's content all rights reserved (`NOTICE.md`); each
  file's notice is written by `pnpm license:headers`, checked by its spec.
- When editing a line, confirm nearby comments are still accurate.
- Refactor with confidence — tests, types, and review catch mistakes. Update
  or remove tests to match the new structure; no orphaned tests or code.
