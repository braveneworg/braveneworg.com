# Agent & Contributor Guidelines

Last updated: 2026-11-26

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

## Directory guides (load on demand)

Before working under a directory, read its `AGENTS.md`:

| File                                     | Covers                                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------------------- |
| [`src/AGENTS.md`](src/AGENTS.md)         | Architecture, TypeScript rules, data fetching, unit testing, naming                   |
| [`src/app/AGENTS.md`](src/app/AGENTS.md) | Components, forms, styling, accessibility, performance — covers `src/components/` too |
| [`src/lib/AGENTS.md`](src/lib/AGENTS.md) | Server Actions, repositories, services, validation, decorators                        |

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
- Payload CMS 3.94 (`payload` + `@payloadcms/*`, all pinned to the same
  exact version) installed into this Next app — admin at `/admin`, REST and
  GraphQL under `/api`, config in `src/payload.config.ts` (imported as
  `@payload-config`), MongoDB through `@payloadcms/db-mongodb`, Lexical rich
  text, Vercel Blob media storage (`@payloadcms/storage-vercel-blob`; uploads
  stay in `media/` on disk without the environment's token, which
  `src/lib/blob-token.ts` picks by `VERCEL_ENV`),
  `@payloadcms/plugin-seo`, and `@payloadcms/ui` for the one component the
  site adds to the admin (`src/components/admin/`). Payload v4 is beta and not
  used; never run `create-payload-app`. `src/app/(payload)/**`,
  `importMap.js` and `src/payload-types.ts` are generated
  (`pnpm generate:importmap`, `pnpm generate:types`): lint, Prettier and
  coverage ignore them, and they never take suppression comments.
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
- Import order is `simple-import-sort` (not `import/order`, which oxlint
  lacks and whose namespace would collide with oxlint's built-in `import`
  plugin). Groups: side-effect → `node:` → react → next → external → `@/` →
  parent → sibling, blank line between each. Always autofixable — run
  `pnpm run lint`, never hand-sort.
- Arrow functions are enforced by core `func-style` + `prefer-arrow-callback`,
  both native to oxlint. App Router special files (`page`, `layout`, `route`,
  …) are exempt in `.oxlintrc.json`, matching the old ESLint setup.
  `eslint-plugin-perfectionist` and `eslint-plugin-prefer-arrow-functions`
  are **not** options here — both depend on `@typescript-eslint/utils` and
  would reintroduce the TS 7 break.
- `PageProps` / `LayoutProps` / `RouteContext` are Next-generated globals, not
  imports. They only exist after `next dev`, `next build`, or `next typegen`,
  which is why `typecheck` runs typegen first — and why lint-staged's staged
  gate calls `pnpm run typecheck` rather than `tsc` directly. A fresh clone
  therefore needs no manual typegen before its first commit.
- lint-staged is configured in `lint-staged.config.mjs`, **not** in
  `package.json` — the TypeScript entry has to be a function
  (`() => 'pnpm run typecheck'`), which JSON cannot express. lint-staged
  appends staged filenames to every string command, and passing input files to
  `tsc` on the CLI makes it ignore `tsconfig.json` and compile with default
  options. The function form is lint-staged's documented escape hatch; keep it.
  `tsc-files` used to fill this role and was removed — under pnpm's isolated
  store it never spawned a compiler and exited 0 on everything.
  See `docs/lessons/tooling/tsc-files-silently-passes-under-pnpm.md`.
- Vitest transforms with **oxc**, not esbuild — an `esbuild` block in
  `vitest.config.ts` is silently ignored. Use `oxc: { target: … }`.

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
- Husky: **pre-commit** blocks `main`, runs gitleaks, lint-staged, and
  `vitest --changed`; **pre-push** requires up-to-date with `origin/main`,
  rejects WIP/`fixup!` commits, then runs the full gate — `pnpm run typecheck`,
  `lint`, `format:check`, and `test:coverage:check`; **commit-msg** runs
  commitlint; **post-merge** reinstalls deps when the lockfile moved.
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
- The staged gate covers exactly what `lint-staged.config.mjs` globs. New
  directories of code need an entry, or they are committed unlinted while the
  hook still reports success.
  See `docs/lessons/tooling/lint-staged-globs-decide-the-staged-gate.md`.
- CI (`.github/workflows/ci.yml`) is two jobs side by side and a third that
  waits for them: `gates` (type check, lint, format, unit tests with
  coverage), `e2e` (MongoDB, seed, build, end-to-end) and `verify`, the one
  check `main`'s ruleset requires ("All CI jobs passed"). `verify` passes
  only when both results are `success`, and the deploy job needs it. A new CI
  step goes into `gates` or `e2e`; a new job is no gate until `verify` needs
  it and tests its result, since nothing else blocks a merge. `gates` has no
  `env:`: the site's placeholder variables belong to `e2e`. The build
  restores webpack's cache from the last build on `main`, keyed on the
  lockfile, `next.config.ts` and the workflow itself; only a push to `main`
  saves it. `scripts/ci-workflow.spec.ts` pins all of it.
  See `docs/lessons/testing/a-workflow-pin-passed-before-the-workflow-changed.md`.
- Keep `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` in the `e2e` job's `env:`. Next
  puts that key into the version of webpack's cache and makes a new one for
  every build that is not given one, so without it the cache is restored and
  never read.
  See `docs/lessons/tooling/a-restored-webpack-cache-was-never-read.md`.
- Both the build and e2e are bound by the runner's two cores, so a change
  meant to make CI faster is measured there, the same step twice in one job,
  before it is called a gain. The e2e config sets no `workers` for that
  reason: a second one was measured and bought nothing.
  See `docs/lessons/testing/a-second-e2e-worker-bought-nothing-on-the-ci-runner.md`.
- The four hook specs run their tests at the same time
  (`describe.concurrent`). A hook test takes its repository pair from
  `hookTest` (`scripts/husky-test-utils.ts`) and `expect` from the same
  argument, never from a `let` shared across tests.
  See `docs/lessons/testing/a-vitest-fixture-tripped-two-lint-rules.md`.

## Payload CMS

- Payload 3 (not 4) runs inside this Next app. Config lives in
  `src/payload.config.ts`; one named export per file in `src/collections/`,
  `src/globals/` and `src/blocks/<name>/config.ts`. Shared field factories
  (`slug`, `link`, `seo`) and access functions live in `src/lib/fields/` and
  `src/lib/access/`.
- Content is read only through `src/lib/repositories/`. Each repository is
  one descriptor handed to `createDocumentReader` (collection, depth, sort,
  and the tags from `src/lib/cache-tags.ts` of everything one document
  embeds); the reader owns `'use cache'` + `cacheLife('days')`, the
  draft/published switch and the access rule. Globals use
  `createGlobalReader`. Routes load a document with
  `loadDocument(repository, slug)` (`src/lib/load-document.ts`), which owns
  draft mode and the 404 and is memoised per request. The
  `afterChange`/`afterDelete` hooks in `src/lib/hooks/revalidate.ts` are the
  only thing that expires the tags. A collection with a public page is one
  entry in `ROUTED_COLLECTIONS` (`src/lib/routed-collections.ts`), which
  gives it its path, its preview and its revalidate hooks, plus a tag, a
  repository and a page.
- The audit, package and Care Plan prices are six number fields on the
  Pricing global (`PRICE_FIELDS` in `src/lib/price-tokens.ts`, built by
  `priceField`). Copy never states one as a number: it holds the field name
  in double braces, a price token (`{{auditPrice}}`), and `priced`
  (`src/lib/repositories/priced.ts`) writes the current price over every
  token in whatever `createDocumentReader` and `createGlobalReader` return,
  drafts included. Both tag their cached reads with `pricing` as well, so a
  saved price expires them. The JSON-LD offer is `lowestUsd` of the
  displayed price, never a second number. Seeds write tokens with
  `priceToken`, and the seed leaves the six settings out: they start at
  `PLAN_PRICES` and are the owner's to change. A read of content that
  bypasses the repositories shows raw tokens. `e2e/pricing.spec.ts` holds
  every sitemap route to it.
- Every lead form posts to a Server Action that hands the form data to the
  lead gate (`src/lib/lead-gate.ts`): parse, honeypot, rate limit, Turnstile,
  with the form's own unverified-policy and messages. The action keeps only
  its side effect. Turnstile facts (host, script, token field, site key) live
  in `src/lib/turnstile.ts`; `TurnstileService.verifySubmission` is the one
  way to ask about a token. In the browser a lead form is built on
  `LeadForm` (`src/components/forms/lead-form.tsx`), the gate's twin: it
  owns the form element, the browser-side check, the alert, the honeypot,
  the Turnstile widget, the submit button and the swap to the thank-you,
  and a form passes its schema, action, fields and thank-you. The shell
  hands the widget each answer of the action: Cloudflare redeems a token
  once, so every answer needs a fresh one or the retry is refused. Never
  render `Turnstile` or the honeypot in a lead form by hand. The skeleton
  is tested once, in `lead-form.spec.tsx`; a form's spec holds only what is
  its own. Every form starts from `FORM_IDLE`, so what a form's state adds
  to `FormState` is optional.
  See `docs/lessons/react-nextjs/a-spent-turnstile-token-refused-every-retry.md`.
- A quote request (`/quote`, `QuoteForm`, `submitQuoteRequest`) is a lead
  form like the others, for a visitor a package does not fit. It is stored
  first, in `quote-requests` (closed to the public, titled by `fullName`,
  which a field hook writes from the two names), then emailed to the public
  email from Site settings: no variable names that address. A failed email
  is logged and the visitor is still thanked; an unverified request is
  refused. The requester is sent nothing: the owner replies to every request
  by hand, and the copy promises "soon" and no time. Nothing on the site
  reads a request's status. The message is counted in words (`countWords`,
  1,500 at most, with a 20,000-character ceiling): the form's counter never
  blocks typing or pasting, and the schema refuses the send. What every
  lead form shares beyond the gate is in `src/lib/validation/form-fields.ts`
  (`optionalWebsite`, `requiredWebsite`, `leadSourceFields`), the admin's
  `source` group in `sourceField` (`src/lib/fields/source.ts`), and the line
  that offers the email and phone after an error in `OtherChannels`. A
  change to what the quote form collects changes the privacy policy
  (`src/seed/legal.ts`) in the same pull request. `e2e/quote.spec.ts` holds
  the round trip.
- Generated files are never edited or annotated: `src/payload-types.ts`
  (`pnpm run generate:types` after any collection or block change),
  `src/app/(payload)/**` and `importMap.js` (`pnpm run generate:importmap`).
  Lint, Prettier and coverage ignore them. The exceptions are four
  hand-written lines in the admin scaffold: `export const instant = false`
  in `src/app/(payload)/layout.tsx`, without which every admin page raises
  "Blocking Route" in the dev overlay whatever the validation level, and
  `await connection()` before the render in that layout and in the admin
  segment's `page.tsx` and `not-found.tsx`, so Cache Components never
  prerenders the admin and meets Payload's `Date.now()` and `new Date()`.
  `src/app/payload-admin.spec.ts` pins all four; re-add them after any
  regeneration.
  See `docs/lessons/react-nextjs/blocking-route-check-ignores-the-validation-level.md`.
- The seed (`pnpm seed`, data in `src/seed/`) is idempotent: every document is
  matched by slug and updated in place, media by file name (files in
  `src/seed/media/`, uploaded only when missing, never re-uploaded), and every
  write sets `context.disableRevalidate`. Copy and prices come only from
  `brave-new-org-business-plan.md` (the six price settings as tokens); anything the owner has not supplied stays a
  marked placeholder, and what they have entered or uploaded in the admin is
  mirrored back into the seed so a re-seed never undoes it. Posts are the one
  exception: launch copy (`src/seed/posts.ts`), created only when their slug
  is missing and never updated, so the admin owns every article from its
  first publish on and a production re-seed can never rewrite or unpublish
  one. A post is written as a draft until the owner publishes it on the live
  site, and as published from then on, so a new database matches the site.
  Two kinds of copy are not in the plan and were written at the owner's
  request for search (2026-11-19), each drawn from the plan and from public
  record: every page's search description (`pages.ts`), and who each package
  is for and its search title (`services.ts`). Each town's headline, intro,
  copy and search title and description (`towns.ts`) are the owner's own,
  written in the admin and mirrored 2026-11-21; its photographs were chosen
  for it. `seed-data.spec.ts` holds the towns apart: no two share a
  paragraph, an intro, a search title or a description.
  A link from seeded rich text to a page of this site is the page's path
  (`link('…', '/audit')`), never the editor's internal link: `RichText`
  resolves no document to an address (`hrefOf`), so an internal link is
  drawn as a link to "#".
  See `docs/lessons/payload/an-internal-link-in-rich-text-went-nowhere.md`.
  An article's search title and description are the live site's, word for
  word, never shortened in the seed (owner, 2026-11-26). `buildMetadata`
  puts every description on one line, so a line break typed in the admin
  never reaches the page's tag. The seed is what CI builds its site from:
  before pushing a change to it, run the e2e specs that walk the sitemap
  against a site built and seeded from the branch.
  See `docs/lessons/testing/a-seed-change-met-a-rule-only-the-built-site-is-held-to.md`.
- A town page (`/web-design/[town]`) opens with what is the town's own:
  its heading and copy beside a photograph of the town, with one of a
  neighborhood laid over its corner (`town-place.tsx`). A photograph that
  is not the business's own carries its `credit` on the Media document
  (author, licence, the addresses of both, what was changed), and the page
  prints it under the photograph: the licence asks for it. A new town gets
  copy and photographs of its own, never another town's with the name
  swapped.
  See `docs/lessons/tooling/a-burst-of-commons-searches-was-rate-limited.md`.
- `withPayload` asks every path of the app for the colour-scheme client hint
  and marks it critical (`Accept-CH`, `Vary`, `Critical-CH`), for the
  admin's theme. A browser that did not send a critical hint drops the
  response and asks again, so every first visit to a page fetched its
  document twice. `next.config.ts` wraps the finished config in
  `clientHintsForAdminOnly` (`src/lib/client-hint-headers.ts`), which moves
  those headers to `/admin/:path*`. Keep the wrapper outside `withPayload`;
  `e2e/first-visit.spec.ts` counts a first visit's document requests on
  every sitemap route.
  See `docs/lessons/payload/a-critical-client-hint-fetched-every-page-twice.md`.
- Server actions write with the Local API and `overrideAccess: true` only for
  collections closed to the public (`audit-requests`).
- Server code logs only through `logger` (`src/lib/logger.ts`), winston
  (owner's choice, 2026-11-26), as `logger.error(message, details)`: never
  `payload.logger`, never `console`, never a helper of a file's own. Each
  line is one JSON object written through the console method of its level
  (an error by `console.error`, so to stderr), and an `Error` among the
  details keeps its name, message and stack. Every error line is also handed
  to the reporter set with `reportErrorsTo`, Sentry once it is started, with
  its message and the Error and none of the other details. Payload's own
  messages and the CLI scripts (`scripts/`) stay on Payload's logger: its
  config takes no winston logger. Vercel drains the logs to Axiom
  (`docs/axiom-setup.md`).
- Payload's own email (the password reset, `payload.sendEmail`) goes through
  `@payloadcms/email-resend`, built by `payloadEmail` in
  `src/lib/payload-email.ts`: `RESEND_API_KEY`, sender `admin@braveneworg.com`,
  off without a key. Reset emails are one per user per hour
  (`Users.auth.forgotPassword`). The lead emails stay in `EmailService` with
  their own sender, `EMAIL_FROM`.
- The $250 audit fee is Stripe Embedded Checkout (`stripe`,
  `@stripe/stripe-js`, `@stripe/react-stripe-js`, pinned exactly). The
  request is stored first; `startAuditCheckout` opens a session, unless
  audits are full; the webhook
  at `/api/stripe/webhook` is the only writer of the request's `payment`
  group, and `auditPaymentState` only reads. What "paid" means and what a
  requester owes are stated once, in the pure module
  `src/lib/audit-payment.ts` (`isPaid`, `PAID`, `amountOwed`): the audit
  slot rule, the admin's Paid column, the submit action and the pay page
  read it and never `payment.paidAt` or a price of their own. One
  `PaymentState` is what `AuditPaymentService` answers, what both checkout
  actions pass on and what the modal and the pay page render; an action
  that cannot answer says `{ kind: 'refused', message }`. The pay page asks
  `AuditPaymentService.bill` and reads no request itself. The price is the `auditPrice`
  setting in the Pricing global. CSP and Permissions-Policy allow Stripe's hosts
  and `payment` (`src/lib/security-headers.ts`). Setup: `docs/stripe-setup.md`;
  why embedded: `docs/adr/0001-embedded-checkout-over-hosted.md`. Import
  `loadStripe` from `@stripe/stripe-js/pure`, never from the bare package:
  that import put Stripe.js, and its two cookies, on every page of the
  site. `e2e/stripe.spec.ts` holds every sitemap route to it.
  See `docs/lessons/react-nextjs/an-import-loaded-stripe-js-on-every-page.md`.
- Audits have a capacity. The rule is one pure module,
  `src/lib/audit-capacity.ts`: an audit slot is held by a Paid Audit whose
  status is New or Contacted, and audits are full when the slots held reach
  the limit on the Audit capacity global (not public, not seeded; 0 closes
  audits). Ask whether audits are full through `AuditCapacityService` and
  nowhere else: `full()` for rendering, cached for hours under the
  `audit-capacity` tag, which the hooks on the global and on audit requests
  expire only when the count moves; `fullNow()` before anything is stored or
  charged (`submitAuditRequest`, `startCheckout`). While full, no request is
  stored and no fee is taken; the audit page, the pay step and
  `AuditsFullIntercept` (a client island the layout renders only then, which
  opens the waitlist in place of following a link to the audit page) all
  show `AuditsFull`. The pay page never decides "full": it is Stripe's
  return URL, and `startCheckout` rules out the request's own payment first.
  A waitlist entry is stored, then emailed to `AUDIT_NOTIFY_EMAIL`; the
  visitor is sent nothing. A request sends no email until it is paid: no
  link to pay to the requester, no "not paid yet" to the owner, both the
  owner's decisions. `e2e/audits-full.spec.ts` closes audits for the
  whole site, so it runs in the `audits-full` Playwright project, after the
  main one; keep any spec that changes the limit there.
- Invoices and estimates (CONTEXT.md, "Invoicing"; why here and not Stripe
  Invoicing: `docs/adr/0003-invoicing-in-the-site-over-stripe-invoicing.md`)
  are two collections closed to the public, `invoices` and `estimates`,
  built from the fields in `src/lib/fields/invoicing.ts`. A document is
  fixed once it is sent, and field access is what holds it: the owner's
  fields are `draftOnly`, and everything sending, paying and cancelling write
  is `serviceOnly`. Never loosen either to make a write go through; a sent
  document is written only past the access rules, by `InvoicingService` (the
  owner's actions) and `InvoicePaymentService` (the client's payment and the
  webhook), which state every rule once and answer the owner in words. The
  rules that are pure are in `src/lib/invoicing.ts` (statuses, total, date
  due, overdue, which is worked out and never stored) and
  `src/lib/business-day.ts` (days are counted in Wake Forest). What a client
  is shown is a view (`src/lib/invoice-view.ts`): the pages and the emails
  are drawn from one and from nothing else, and a view has no time spent, no
  token, no id and no address in it. Sending writes one stamp
  (`invoiceSending`) and the preview of a draft is drawn from the same stamp.
  Sending writes first and emails after, so no client is sent a link to a
  page that does not exist. An invoice has two writers of "paid", the
  webhook and the owner's recorded payment: both go through
  `InvoicePaymentService.closeCheckout` or its reading of Stripe first, and
  the webhook never writes over an invoice that is no longer `sent`. The
  webhook tells an invoice's session from an audit's by the id in its
  metadata (`SessionOwner` in `StripeService`). A number comes from a run in
  `document-numbers`, moved and read back in one step of the database
  (`takeNumber`); never read a counter and then write it.
  See `docs/lessons/payload/a-counter-read-then-written-gave-two-drafts-one-number.md`.
  The pages are `/invoice/[token]` and `/estimate/[token]`, in no sitemap and
  `noindex`; `DocumentPageService` answers what one shows, and a draft
  answers 404 to all but a request signed in to the admin
  (`isAdminSession`). The pay button is a `LeadForm`, so Turnstile is
  verified by the lead gate before a Checkout Session is opened. The admin's
  buttons (`DocumentActions`, a `ui` field) call one Server Action,
  `runInvoicingAction`, which checks the session itself: a Server Action is
  a public endpoint and the collections' access rules do not reach it. The
  admin has no Tailwind; a component there is styled with a CSS module on
  the admin's custom properties. After changing a custom admin component's
  path, run `pnpm run generate:importmap`. Any active promo code works on any
  invoice (the owner's choice; do not add a cap). A change to what an
  invoice holds changes the privacy policy (`src/seed/legal.ts`) in the same
  pull request. `e2e/invoice.spec.ts` holds the round trips and runs axe on
  both pages, which the sitemap walk never reaches.
- The admin login is behind a Turnstile challenge
  (`src/lib/login-challenge.ts`), enforced in two places. `src/proxy.ts`
  redirects the page, `/admin/login`, to `/login-challenge`. The login itself
  is refused by `requireLoginChallenge` (`src/lib/hooks/`), a
  `beforeOperation` hook on Users: without the signed pass cookie or an
  `x-turnstile-token` header Cloudflare accepts, every login is a 403, by
  REST, by GraphQL or by any route Payload adds. Guard a Payload operation
  with a hook on the operation, never by matching its URL, and verify a
  Turnstile token in one place only: Cloudflare redeems each one once. A
  failed challenge lands on `/login-challenge/failed`. Keep the e2e login
  helper sending the header, and never put the YouTube host in the CSP
  anywhere but that one page.
  See `docs/lessons/payload/a-url-guard-missed-the-graphql-login.md`.

## Design system and styleguide

- The reference is the "3 · Blueprint" row of the owner's design canvas: a
  phone board at 390, a tablet board at 834 and a fluid desktop board at 1280. `docs/design/blueprint-boards.md` links it, says how to render the
  boards for comparison, and lists the deliberate departures. Match the
  boards; do not reinterpret them. The tokens are in `src/app/globals.css`
  (colours, the pixel-named `--text-*` sizes the boards set outside
  Tailwind's scale, the two fonts); every custom `--text-*` size must also be
  listed in `cn()` (`src/lib/utils.ts`), or tailwind-merge reads it as a
  colour and drops it.
  See `docs/lessons/tooling/tailwind-merge-reads-a-custom-text-size-as-a-colour.md`.
- Phone and desktop layouts switch at `md`; the sticky Call / Get-audit bar
  stays below `lg`. Bands are spaced by their top padding alone; the footer's
  margin closes the page.
- Copy the boards show but the business plan does not support stays an
  owner-editable field, never a hardcoded claim: the service `highlight` tag
  ("Most chosen") is left empty, and the footer `legal` line holds the legal
  name without the boards' "Licensed and insured". The hero
  `imagePlaceholder` holds the frame when a hero has no image.
- The business is written "Brave New Org, LLC" wherever it is named: titles,
  cards, feeds, JSON-LD, emails, the footer, the seed, the docs. The header's
  logo and brand alone stay "Brave New Org". `scripts/legal-name.spec.ts`
  fails on a mention in `src/` without it; the sender name in `EMAIL_FROM` is
  the one stated exception (README decisions log). The rule is for copy
  written here. What the owner writes in the admin is mirrored into the seed
  word for word: never add ", LLC" to it (owner rule, 2026-11-22). Their
  sentences that name the business without it are listed in that spec
  (`OWNER_WORDING`), and a new one joins the list only when the live site
  has it.
  See `docs/lessons/payload/a-mirror-added-llc-to-the-owners-wording.md`.
- Orange has two jobs and no other (owner's picks, 2026-11-19, rows 3e · 1
  and 3e · 2). The audit button: `Button` draws every link to the audit
  page as its `audit` variant, navy text on the orange, whatever variant it
  was given, and the audit form's two buttons name it. The marks: the
  letterhead rule, the eyebrows, the icons, the package glyphs, the first
  step's rule. Links, every other button, prices and focus outlines stay
  the accent blue. Each orange token in `globals.css` names the ground it
  passes on; never set white text on orange (2.8:1), and text on a navy
  band is `orange-light`, since the band's glow lightens the ground.
  `e2e/eyebrow-contrast.spec.ts` measures it on every sitemap route.
  See `docs/lessons/testing/axe-passed-orange-text-on-a-lit-band.md`.
- A heading that is a link is drawn by `HeadingLink`
  (`src/components/ui/heading-link.tsx`), never by a bare `Link`: the accent
  blue, underlined only under the pointer, closed by an arrow that stays
  beside the last word. `RichText` does the same for a heading an editor
  links. `e2e/heading-links.spec.ts` holds every sitemap route to it, on a
  phone.
  See `docs/lessons/react-nextjs/an-icon-after-a-heading-wrapped-onto-a-line-of-its-own.md`.
- An outside link, a link to a web address on another site, always opens in
  a new tab and ends in one up-right arrow, and no other link opens a new
  tab (owner rule, 2026-11-21). `isOutsideLink` (`src/lib/outside-link.ts`)
  is the one place that decides, from the address and
  `NEXT_PUBLIC_SERVER_URL`: a site path, an anchor, `tel:`, `mailto:` and a
  full address that names this site, with or without `www`, are inside.
  Every link whose address an owner enters as an address (a link field, a
  website field, rich text) is drawn by `AnyLink`
  (`src/components/ui/any-link.tsx`) or by a primitive built on it
  (`Button`, `HeadingLink`, `LiveSiteLink`, `RichText`), never by a bare
  `<a>` or `Link`, and no link states a `target` of its own. A link whose
  scheme or path is fixed in code (`PhoneLink`, a `mailto:`, a town's page)
  cannot leave the site and stays a plain one. The arrow's box
  draws the "Opens in a new tab" bubble from CSS (`outside-tip`,
  `globals.css`) under a pointer that can hover and on keyboard focus; the
  link's hidden words say it to a screen reader and the box is
  `aria-hidden`, so it is heard once. `OutsideLinkTips`, mounted once by the
  layout, hides the open bubble on Escape and turns one that would leave the
  screen. `rel` is `noopener` alone, with `nofollow` on the live site link
  only; the referrer is sent, which is why `react/jsx-no-target-blank`
  allows it. The rich text link drawer has no "Open in new tab" box
  (`richTextLinkFields`), and a `newTab` stored before is not read. Orange
  is not used here. `e2e/outside-links.spec.ts` holds every sitemap route to
  it.
- The quote band (`quoteBand`, `quote-band.tsx`) stands flush under the
  packages on the home page and on Services: the hero's navy, glow and
  rings, straight edges, no heading. On Services the route draws the
  add-ons after the packages; a quote band straight after the packages
  keeps its place and the add-ons follow it (`addOnsAt`). Its block holds the owner's sentence
  alone, in an editor that offers bold and nothing else. The white "Request
  a quote" button, the outlined Call button behind its `orange-light`
  handset and "or email us at" are fixed in code, and the phone and the
  public email are read from Site settings when the band is drawn
  (`SiteQuoteBand`). A block that needs a global takes it the same way: an
  async wrapper in `render-blocks`, and a plain component for the
  styleguide and the spec. The band is not on the boards
  (`docs/design/blueprint-boards.md`). The quote page is in neither the
  header nor the footer; the band is the way to it.
- Every block and every primitive has an example and a spec. Block examples
  live in `src/components/blocks/<name>.example.ts`, shared by the spec and
  `/styleguide` (development only, a 404 in production). Adding a block means
  a Payload config, a component, an example, a spec and a `render-blocks`
  case.

## Performance and accessibility budgets

- `pnpm e2e` runs axe (WCAG 2.2 AA) on every sitemap route and must report no
  violations. Every page keeps the header `tel:` link and, below `lg`, the
  sticky Call / Get-audit bar. CI runs it after the build, and a change that
  fails it, or any other CI gate, does not merge. CI retries a failed e2e test
  once for a second trace, and a test that passes only on the retry still
  fails the run (`failOnFlakyTests`, pinned by `scripts/e2e-config.spec.ts`).
  See `docs/lessons/testing/a-flaky-e2e-test-passed-the-gate.md`. Vercel's Git integration is
  off (`vercel.json`): the `deploy` job in `ci.yml` deploys production only
  after the gates pass on `main`, and a pull request gets no preview
  deployment. Never make a Vercel check a required status. Both are pinned by
  `vercel.json.spec.ts` and `scripts/ci-workflow.spec.ts`.
- `pnpm e2e` also holds every sitemap route but the home page to the fold
  (`e2e/fold.spec.ts`): on a 1280 × 720 laptop and on a 768 × 1024 tablet,
  above its sticky bar, the first content after the band that holds the h1
  starts above it. A hero's phone hangs over the block below instead of
  pushing it down: the hero marks its band `data-hang`, and a block that can
  stand beside the hang takes `beside-hang` (`src/app/globals.css`). A new
  block that follows a hero either takes it or gets the white the band
  leaves below itself. The home page keeps the boards' landing hero and is
  the one exception.
- Performance is **not enforced automatically**. Lighthouse was removed from
  CI, so the budgets (mobile preset, on `/`, `/services`,
  `/work/north-carolina-pro-services` and `/web-design/wake-forest`:
  performance ≥ 0.95, LCP ≤ 2000 ms, CLS = 0) are a manual check until the
  owner adds a replacement: `pnpm run build && pnpm start`, then Lighthouse in
  Chrome DevTools (Navigation mode, Mobile) on each route. README "Testing"
  has the steps. Whether search engines may crawl and index the site is one
  constant, `SITE_INDEXABLE` (`src/lib/seo/indexing.ts`), and it is `true`:
  the site is open to search engines. `robots.txt`, the layout's robots tag
  and the `X-Robots-Tag` header in `next.config.ts` all read it, and nothing
  else states any of the three. Lighthouse's SEO score should be 1. Closing
  the site again is a pull request of its own (README "Launch checklist"). A page that
  must stay out of search whatever the switch says states `noindex` in its
  own `metadata`.
- The nonce CSP in `src/proxy.ts` is strict: no `'unsafe-eval'` in production,
  third parties limited to Turnstile, Stripe and (when enabled) Vercel
  Analytics and Google Analytics.
  Client code that probes `eval` trips it — see the Zod `jitless` setting.
- Google Analytics is opt-in, and off until `NEXT_PUBLIC_GA_MEASUREMENT_ID`
  holds a GA4 measurement ID (`googleAnalyticsId`, `src/lib/google-analytics.ts`,
  which also holds the Google tag's snippet and the hosts the CSP names).
  With an ID, `GoogleAnalytics` shows the consent banner and loads the tag
  only after "Allow": before that, nothing is requested from Google and no
  cookie is set. The answer lives in the browser's local storage
  (`src/lib/analytics-consent.ts`); the footer's "Cookie settings" asks
  again, and a no on a page that has the tag reloads it, since nothing else
  unloads a script. Advertising storage stays denied. The banner sits on top
  of the action bar below `lg` and never over it. A change to what is
  collected, to the cookies or to the banner's promise changes the privacy
  policy (`src/seed/legal.ts`) in the same pull request.
  `e2e/analytics-consent.spec.ts` holds all of it, with Google's hosts
  answered locally; every other spec starts as a visitor who refused.
  See `docs/lessons/testing/a-stand-in-script-hid-what-the-real-tag-sent.md`.
- The site sends Google Analytics ten key events and no more (owner's limit,
  2026-11-25): `KEY_EVENTS` in `src/lib/key-events.ts` is the whole list,
  and `sendKeyEvent` the one way to send one. It does nothing without the
  tag, so nothing is sent without a yes. Four are a press on a link (a
  phone number, an email address, the audit page, the quote page), read
  from the link's address by `keyEventForLink` and heard by one listener,
  `KeyEventClicks`, which `GoogleAnalytics` mounts beside the tag: never
  give a link a handler or a marker of its own for this. Five are a lead
  form the action accepted, never the press on its button: a form names its
  event in `LeadForm`'s `keyEvent`, and one that is no conversion (the
  invoice's pay button) names none. One is the audit fee, sent with its
  amount by `AuditCheckout` when the server confirms a payment made on that
  page. An event carries its name and nothing a visitor typed. The owner
  marks each name as a key event in the Analytics console by hand (README
  "Production setup"), so a renamed event is counted as nothing until it is
  marked again: do not rename one, and an eleventh takes the place of one
  of the ten. The payment is not Google's `purchase`, which must carry a
  transaction ID the browser does not have.

## Conventions

- Secure defaults always (CORS, cookie flags, rate limits); least privilege;
  validate and sanitize all external input. Config and secrets in env vars —
  never hardcoded. Auth cookies are `httpOnly`/`secure`/`sameSite`; web
  storage only for non-sensitive client state.
- Dependencies: reuse an existing one before adding (check `package.json`);
  weigh bundle size, maintenance, security, and MIT compatibility.
- When editing a line, confirm nearby comments are still accurate.
- Refactor with confidence — tests, types, and review catch mistakes. Update
  or remove tests to match the new structure; no orphaned tests or code.
