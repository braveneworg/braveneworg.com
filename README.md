# next-kitchen-sink

The Brave New Org marketing site — Next.js App Router, React 19, TypeScript 7, Tailwind v4 and Payload CMS 3, wired up
with a full test and quality-gate toolchain.

## Initialising a generated project

This is a GitHub template repository. Generate a project from it, then run the one-shot initialiser:

```bash
gh repo create <org>/my-app --template braveneworg/next-kitchen-sink --private --clone
cd my-app
pnpm install            # also installs the Husky hooks via `prepare`
pnpm run init-template  # rewrites the template's identity, then deletes itself
```

`init-template` takes the project name from the `origin` remote — override it with `--name`, and set the blurb and
copyright holder with `--description` and `--author`. It rewrites `package.json` (name, description, version reset to
`0.1.0`, template-only keywords dropped), `README.md`, `LICENSE`, and `COVERAGE_METRICS.md` — reseeding the coverage
baseline from `vitest.config.ts`'s thresholds rather than inheriting this template's own numbers. It also removes
`docs/lessons/` and every deep link into it — those files record incidents from this repository's history, not the new
project's — leaving the convention in `AGENTS.md` so the new project writes its own. It then deletes itself, its spec,
and this section. Preview the whole thing with `--dry-run`.

The coverage baseline matters most here: a generated project inherits `COVERAGE_METRICS.md`, and the template's own
100% is not the new project's achievement. `init-template` reseeds it from the thresholds, so the regression gate is
meaningful from the first run without failing the moment an uncovered line appears.

> Generated projects are one-way copies. They share no history with this template and have no upstream link, so
> improvements made here do not flow into projects already generated.

## Tech stack

| Area         | Choice                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| Framework    | [Next.js 16](https://nextjs.org) — App Router, Turbopack in dev, webpack for production builds           |
| UI runtime   | [React 19](https://react.dev) — Server Components by default                                             |
| Language     | [TypeScript 7](https://www.typescriptlang.org) in strict mode                                            |
| Styling      | [Tailwind CSS v4](https://tailwindcss.com) via `@tailwindcss/postcss`, Blueprint tokens in `globals.css` |
| CMS          | [Payload 3](https://payloadcms.com) in the same Next app — MongoDB, Lexical, S3 media, plugin-seo        |
| Components   | Own primitives in `src/components/ui` — no component library                                             |
| Icons        | [lucide-react](https://lucide.dev)                                                                       |
| Content data | Payload Local API through cached, tagged repositories in `src/lib/repositories`                          |
| Forms        | [React Hook Form 7](https://react-hook-form.com) + [Zod 4](https://zod.dev)                              |
| Testing      | [Vitest 4](https://vitest.dev), Testing Library, happy-dom/jsdom, v8 coverage; Playwright + axe          |
| Linting      | [oxlint 1](https://oxc.rs) — **not** ESLint (see [Why oxlint](#why-oxlint-and-not-eslint))               |
| Formatting   | [Prettier 3](https://prettier.io) + `prettier-plugin-tailwindcss`                                        |
| Git hooks    | [Husky 9](https://typicode.github.io/husky), lint-staged, commitlint (Conventional Commits)              |

Class composition uses `clsx` / `tailwind-merge` / `class-variance-authority` through `cn()` in `src/lib/utils.ts`.

## Requirements

| Requirement  | Version   | Notes                                                                                                                                              |
| ------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **mise**     | any       | Installs the two below. See [mise.jdx.dev](https://mise.jdx.dev/getting-started.html).                                                             |
| **Node.js**  | `24.21.0` | Pinned in `mise.toml`. `engines.node` records the same floor but pnpm does not enforce it, so use mise, not a global install.                      |
| **pnpm**     | `12.10.1` | Pinned in `mise.toml`, and in `packageManager` for corepack. pnpm does not enforce the pin itself (`pmOnFail: ignore`, see `pnpm-workspace.yaml`). |
| **gitleaks** | any       | _Optional but recommended._ The pre-commit hook scans staged changes for secrets and warns (does not fail) if gitleaks is missing.                 |

## Getting started

```bash
# 1. Install the pinned Node and pnpm (both come from mise.toml)
mise install

# 2. Install dependencies — this also installs Husky hooks via `prepare`
pnpm install

# 3. Start the dev server
pnpm run dev
```

The app runs at [http://localhost:3000](http://localhost:3000).

Not using mise? Install the Node version from `mise.toml` yourself and run `corepack enable`, which reads the pnpm
version from `packageManager`. Nothing will stop you running a different Node, so the pin is yours to keep.

Optional, recommended for the secret-scanning hook:

```bash
brew install gitleaks   # or see https://github.com/gitleaks/gitleaks
```

> `PageProps`, `LayoutProps`, and `RouteContext` are globals Next generates into `.next/types` — they don't exist until
> `next dev`, `next build`, or `next typegen` has run. Nothing here requires you to run `typegen` by hand: `pnpm run dev`
> and `pnpm run build` generate them, and `pnpm run typecheck` (which the pre-commit hook calls) runs `next typegen`
> first. `pnpm run typegen` exists for the case where you want the types without starting anything.

## Scripts

### Development

| Script             | What it does                                              |
| ------------------ | --------------------------------------------------------- |
| `pnpm run dev`     | Dev server with Turbopack                                 |
| `pnpm run build`   | Production build (webpack)                                |
| `pnpm run start`   | Serve the production build                                |
| `pnpm run typegen` | Generate `.next/types` without starting a server or build |

### Quality gates

Run all four before committing:

| Script               | What it does                                              |
| -------------------- | --------------------------------------------------------- |
| `pnpm run typecheck` | `next typegen` then `tsc --noEmit`                        |
| `pnpm run test:run`  | Full test suite, once                                     |
| `pnpm run lint`      | oxlint with `--fix`, zero warnings tolerated              |
| `pnpm run format`    | Prettier write (`format:check` to verify without writing) |

```bash
pnpm run typecheck && pnpm run test:run && pnpm run lint && pnpm run format
```

Run them as separate commands, not piped — piping hides a non-zero exit from an earlier stage.

### Testing

| Script                         | What it does                                                                |
| ------------------------------ | --------------------------------------------------------------------------- |
| `pnpm run test`                | Watch mode, dot reporter, quiet                                             |
| `pnpm run test:run`            | Single run — use this in CI                                                 |
| `pnpm run test:watch`          | Watch mode with full reporter output                                        |
| `pnpm run test:ui`             | Vitest browser UI                                                           |
| `pnpm run test:coverage`       | Coverage report into `coverage/`                                            |
| `pnpm run test:coverage:check` | Coverage plus the regression gate in `scripts/check-coverage-regression.ts` |

Coverage thresholds are 95% for statements, branches, functions, and lines, with a 2% regression tolerance. See
[`COVERAGE_METRICS.md`](COVERAGE_METRICS.md) for the full policy.

## Project structure

```
src/
├── app/
│   ├── (frontend)/         # Public site — routes, layout, pages
│   ├── (payload)/          # Payload admin + REST/GraphQL routes (generated)
│   └── globals.css         # Tailwind entry + Blueprint design tokens
├── collections/            # Payload collections
├── components/
│   └── ui/                 # Design-system primitives
├── lib/                    # Server Actions, repositories, services, utils
├── payload.config.ts       # Payload config (`@payload-config`)
└── payload-types.ts        # Generated by `pnpm generate:types`
scripts/                    # Repo tooling (coverage regression check)
docs/lessons/               # Repo-specific lessons, grouped by category
```

### Path aliases

| Alias             | Resolves to             |
| ----------------- | ----------------------- |
| `@payload-config` | `src/payload.config.ts` |
| `@/*`             | `src/*`                 |
| `@/components/*`  | `src/components/*`      |
| `@/lib/*`         | `src/lib/*`             |
| `@/utils/*`       | `src/lib/utils/*`       |
| `@/hooks/*`       | `src/hooks/*`           |

## Conventions

- **Commits** follow [Conventional Commits](https://www.conventionalcommits.org) with a gitmoji:
  `type(scope): <gitmoji> subject`. Header ≤50 characters, body and footer lines ≤72. commitlint enforces this in the
  `commit-msg` hook.
- **Git hooks** (Husky): `pre-commit` blocks commits to `main`, scans for secrets, runs lint-staged and tests for
  changed files; `pre-push` requires the branch to be current with `origin/main`, rejects WIP commits, and runs the
  full gate (typecheck, lint, format check, tests plus the coverage regression check); `post-merge` reinstalls
  dependencies when the lockfile or `package.json` moved. Machinery shared between the four lives in
  [`.husky/lib.sh`](.husky/lib.sh), and each hook's behaviour is covered by a spec in [`scripts/`](scripts).
- **Imports** are sorted automatically by `simple-import-sort` — run `pnpm run lint`, never hand-sort.
- **Tests** are written first. Every feature and bug fix ships with them.
- **lint-staged** is configured in [`lint-staged.config.mjs`](lint-staged.config.mjs), not `package.json`. Its
  TypeScript entry must stay a function — lint-staged appends staged filenames to string commands, and passing input
  files to `tsc` makes it ignore `tsconfig.json` and pass on code the build rejects. Its globs are also the whole of
  what the staged gate covers: a directory with no entry is committed unlinted, so add one when you add code.

Full contributor and AI-agent guidelines live in [`AGENTS.md`](AGENTS.md), with per-directory guides in
[`src/AGENTS.md`](src/AGENTS.md), [`src/app/AGENTS.md`](src/app/AGENTS.md), and [`src/lib/AGENTS.md`](src/lib/AGENTS.md).

## Why oxlint and not ESLint?

`typescript-eslint` hard-throws on TypeScript 7, which makes the entire ESLint stack incompatible with this project's
compiler. oxlint parses TypeScript natively in Rust and has no `typescript` peer dependency.

Three ESLint plugins are still used — `eslint-plugin-security`, `eslint-plugin-better-tailwindcss`, and
`eslint-plugin-simple-import-sort` — loaded through oxlint's `jsPlugins` bridge. **That bridge is alpha and not covered
by semver.** This is a deliberate, accepted trade-off. If an oxlint upgrade makes those rules silently disappear, that
is the cause: pin oxlint rather than deleting the rules.

See [`docs/lessons/tooling/typescript-7-has-no-js-compiler-api.md`](docs/lessons/tooling/typescript-7-has-no-js-compiler-api.md) for the full background.

## License

MIT © Michaux Kelley
