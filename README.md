<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# braveneworg.com

The Brave New Org, LLC marketing site — Next.js App Router, React 19, TypeScript 7, Tailwind v4 and Payload CMS 3, wired up
with a full test and quality-gate toolchain.

## What this is

Brave New Org, LLC sells flexibly priced websites to service businesses in the Triangle. This repository is its own website and
its first case study: the public site and the Payload admin run in one Next.js app. The owner edits every page, package,
town and post in `/admin`; the site reads that content through cached repositories and shows a change on the next page
load after it is published.

Copy, packages and prices come from the owner's business plan, which is kept outside this repository. Nothing on the
site is invented; anything the owner has not supplied yet is a visible placeholder (see
[Owner-supplied placeholders](#owner-supplied-placeholders)).

## Tech stack

| Area         | Choice                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| Framework    | [Next.js 16](https://nextjs.org) — App Router, Cache Components, Turbopack in dev, webpack for builds    |
| UI runtime   | [React 19](https://react.dev) — Server Components by default                                             |
| Language     | [TypeScript 7](https://www.typescriptlang.org) in strict mode                                            |
| Styling      | [Tailwind CSS v4](https://tailwindcss.com) via `@tailwindcss/postcss`, Blueprint tokens in `globals.css` |
| CMS          | [Payload 3.97](https://payloadcms.com) in the same Next app — MongoDB, Lexical, Vercel Blob media, SEO   |
| Components   | Own primitives in `src/components/ui` — no component library                                             |
| Icons        | [lucide-react](https://lucide.dev)                                                                       |
| Content data | Payload Local API through cached, tagged repositories in `src/lib/repositories`                          |
| Forms        | [React Hook Form 7](https://react-hook-form.com) + [Zod 4](https://zod.dev), one schema for both sides   |
| Email        | [Resend](https://resend.com) with [React Email](https://react.email) templates in `src/emails`           |
| Captcha      | [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/), no npm dependency                  |
| Testing      | [Vitest 4](https://vitest.dev), Testing Library, v8 coverage; Playwright + axe                           |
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
| **Docker**   | any       | Runs the local MongoDB from `docker-compose.yml`.                                                                                                  |
| **gitleaks** | any       | _Optional but recommended._ The pre-commit hook scans staged changes for secrets and warns (does not fail) if gitleaks is missing.                 |

## Local setup

```bash
# 1. Install the pinned Node and pnpm (both come from mise.toml)
mise install

# 2. Install dependencies — this also installs Husky hooks via `prepare`
pnpm install

# 3. Start MongoDB 8 on port 27017, with its data in a named Docker volume
docker compose up -d

# 4. Create your local environment file, then fill it in (see below)
cp .env.example .env

# 5. Load the business-plan content: pages, packages, towns, the three case studies, globals
pnpm seed

# 6. Start the dev server
pnpm run dev
```

The site runs at [http://localhost:3000](http://localhost:3000) and the admin at
[http://localhost:3000/admin](http://localhost:3000/admin).

**`.env`.** `.env.example` lists every variable with a placeholder. For local work, set `PAYLOAD_SECRET` and
`PREVIEW_SECRET` to long random strings (`openssl rand -hex 32`), keep `DATABASE_URL` pointing at the Docker MongoDB,
and use Cloudflare's published Turnstile test keys (site key `1x00000000000000000000AA`, secret
`1x0000000000000000000000000000000AA`), which always pass. Email sends fail without a Resend key; audit requests are
still stored and the failure is logged, and the admin logs a password reset email instead of sending it. The $250
audit fee needs Stripe test keys and the Stripe CLI forwarding webhooks; without them the form still takes requests
and offers no pay button. [`docs/stripe-setup.md`](docs/stripe-setup.md) has the steps. Never commit `.env`.

**The first admin user.** The first visit to `/admin` shows "Create first user". The account you create there is the
owner's login; further users are added from the Users collection.

**Seeding again.** `pnpm seed` matches every document by slug and updates it in place, so running it twice leaves one
copy of each. Media is matched by file name: the files in `src/seed/media/` are uploaded only when the database has no
file of that name, and an existing upload keeps its file and URL and gets only its alt text refreshed. Blog posts are
launch copy: `src/seed/posts.ts` is written once, and a post whose slug already exists is left exactly as the admin
has it, so publish and edit articles in the admin without fear of a re-seed. A new post is seeded as a draft; once it
is published on the live site the seed marks it published too, so a new database starts with the same articles live
(both posts, since 2026-11-15). It does not expire the site's
cache (it runs outside Next.js); restart the dev server after seeding.

**Promo codes.** The seed creates the promo codes it is given. It holds none itself, and no shape of one either: this
repository is public. Two variables, read only by `pnpm seed`, tell it what to create:

- `PROMO_CODES_DIR` names a folder outside this repository, as an absolute path. List the codes in Markdown files
  there, each code between backticks (a table works well).
- `PROMO_CODE_SHAPES` says what a code looks like and what it gives: a JSON list with one entry for each kind of code.
  An entry has a `prefix` (what the code starts with; `""` for none), `letters` (the capitals and digits the rest is
  drawn from), a `length` (how many of them follow the prefix), and either a `percent` (a flat code) or a `ladder`
  (steps of `redemptions` at a `percent`; after the last step the code stays at that percent).

```
PROMO_CODE_SHAPES='[{"prefix":"XA","letters":"ABCDEFGH","length":8,"percent":50},{"prefix":"XB","letters":"ABCDEFGH","length":8,"ladder":[{"redemptions":3,"percent":33},{"redemptions":3,"percent":20}]}]'
```

`pnpm seed` then creates every listed code the database lacks, with the ladder of its shape, and leaves the rest as
the admin has them. A string between backticks that is as long as a code and fits no shape stops the seed. With no
folder named the seed creates no code. With a folder named and `PROMO_CODE_SHAPES` unset or empty it still runs: it
seeds everything else, creates no code, and ends on a warning that names the lists it left unread. Set the shapes and
run it again to create them.

`pnpm generate:promo-codes` draws new codes from the shapes and writes them into that folder as new lists: the flat
codes in `promo-codes-flat-v2.md`, the tiered ones in `promo-codes-tiered-v2.md`, ten of each shape unless
`--count 30` says otherwise. It prints where the lists went and how many codes each holds, never a code or a shape,
and touches no database: a code works once `pnpm seed` has created it. The number is the list's version: a name with
no `-v<n>` before `.md` is a first version, and each run writes the version after the folder's newest, so no list is
ever written over. The seed reads only the lists of the folder's newest version and names them when it finishes, so
after a run the older lists are left unread. Their codes are not switched off: the seed never changes a code the
database has, so a code from an older list works until you switch it off in the admin. The script refuses a folder
inside this repository, draws no code a list already holds, and uses the system's cryptographic random numbers.

The site itself needs neither variable, on
Vercel or anywhere else: it knows only that a code is six to 32 letters and digits, and asks the database whether one
exists. Keep the shapes private and give them letters enough: a shape allows as many codes as its `letters`, counted,
to the power of its `length`, and guessing gets ten tries per address every ten minutes. The end-to-end run names
`e2e/promo-codes` and the made-up shapes in its workflow, all public: never seed that folder into a database a real
site reads.

**Seeding the live database.** A new file in `src/seed/media/` is uploaded to the Blob store of the environment the
seed runs in, and a shell is the development environment: from a checkout whose `.env` names the live database,
`pnpm seed` writes the Media document to production and the file to this machine's `media/` folder, and the live site
then links to a file its store does not have. Seed production with `VERCEL_ENV=production pnpm seed`, which uploads
to the production store (it needs `BLOB_PROD_READ_WRITE_TOKEN` in `.env`), and afterwards ask the site for each new
file: `/api/media?where[filename][contains]=<name>`, then open its `url`.

**Keeping the seed current.** The seed is the record of the content, so an edit made in the admin that should survive
the next re-seed is copied back into `src/seed/` (and a new upload into `src/seed/media/`, with its alt text in
`src/seed/media.ts`). Values the seed does not know about are overwritten by the next `pnpm seed`.

> `PageProps`, `LayoutProps`, and `RouteContext` are globals Next generates into `.next/types` — they don't exist until
> `next dev`, `next build`, or `next typegen` has run. `pnpm run typecheck` runs `next typegen` first, so nothing here
> requires running it by hand.

## Editing the site (for the owner)

Everything is edited at `/admin`. Nothing needs a developer or a redeploy.

- **Pages** (Home, Services, Work, About, Request a website audit, Request a quote, Contact, Privacy Policy, Terms of
  Service). Each page is a stack of blocks:
  hero, packages, quote band, case-study teaser, reviews, towns, process steps, FAQ, call-to-action banner, rich text,
  comparison table and stats. Add, remove and drag blocks to reorder them. The **SEO** tab sets the title and description Google
  shows; leave it empty to use the page's own title and hero subheading.
- **Links to other sites.** Type the full address (`https://…`) wherever a link is asked for: a button, the nav, the
  footer, or a link in text. A link to another site always opens in a new tab and ends in a small up-right arrow, and a
  link to a page of this site never does; there is no "Open in new tab" box to tick. For a page of this site, type its
  path (`/services`).
- **Live preview.** On a page, case study, town or post, press **Live Preview** to see the draft beside the editor; it
  refreshes as you type. Changes save as a draft automatically and are not public until you press **Publish changes**.
  The **Preview** button opens the draft in its own tab, with a bar at the top to leave preview.
- **Services** hold each package: the price as it should read, the timeline, what's included, who it's for, and tiers
  for the Care Plan. The price is written around a price token ("from {{launchSitePrice}}"), so the number comes from
  **Pricing**; search engines are told the lowest dollar amount the price shows. Tick **Show on the home page** for the
  packages the home page lists. A change appears everywhere the package is shown.
- **Prices** are set in one place, **Pricing** (under Globals): the website audit, the three packages, and the two
  Care Plan tiers, each a whole number of dollars. Change one, press **Save**, and it changes on every page that names
  it, in what search engines are told, and, for the audit, in what Stripe charges from the next payment on. Copy never
  states one of these prices as a number. It names the setting by its token, which the description under each field
  shows: write "A website audit is {{auditPrice}}." and the page reads "A website audit is $250." The tokens are
  `{{auditPrice}}`, `{{launchSitePrice}}`, `{{rebuildPrice}}`, `{{growthSitePrice}}`, `{{carePlanEssentialPrice}}` and
  `{{carePlanPlusPrice}}`; they work in any text or rich text field of a page, post, service, case study, town or
  global. A price typed as a number ("$250") stays as typed and does not follow the setting, and a misspelt token shows
  on the page as written.
- **Case studies** take before-and-after numbers and testimonials as they come in. Add only real numbers; an empty
  list simply hides that section. The Work page lists them in the order they were created, so the first one written
  stays first and a new one joins the end.
- **Towns** are the service-area pages at `/web-design/<town>`. Link a case study to a town to show it as local proof.
- **Privacy Policy** and **Terms of Service** are two of the Pages, at `/privacy` and `/terms`: a hero that names the
  document, then the whole document in one rich text block. Edit the text in place, and change the "Last updated" line
  at its top whenever what the document says changes. The privacy policy states what the site does with a visitor's
  information, so it has to change when the site does: a new form field, a lead that starts being stored, a provider
  added or dropped. The seed holds the same text in `src/seed/legal.ts`; an edit made here is copied back there (see
  "Keeping the seed current"), or the next `pnpm seed` restores the seeded text.
- **Posts** are the blog. Each needs an excerpt for the list and a publish date. **Author**, in the sidebar, is the
  name printed after "by" on the line under the date, in the list and over the article. It starts as Michaux Kelley;
  type another name there for a post someone else wrote.
- **Testimonials** hold the quote and who said it; a reviews block shows nothing until one exists.
- **Audit requests** arrive from the form at `/audit`, newest first, with where the visitor came from. The **Payment**
  column reads **Paid** or **Unpaid**: a paid one is a video to record within two business days, and the only kind you
  are emailed about. An unpaid request sends no email to anyone: it is someone who filled in the form and did not pay,
  and this list is the one place it shows. The payment group beside it is written by Stripe and never edited by hand;
  refunds are made in the Stripe dashboard. Set the status as you work through them and keep notes in the internal
  note, which the requester never sees. A note reading `captcha: not verified (no-JS submit)` means the request came in
  without the captcha (usually JavaScript off); see the decisions log. A paid request holds an **audit slot** while its status is New or Contacted: set it to
  **Audit sent** when the video goes out (or to Won or Lost), or it goes on holding the slot.
- **Quote requests** arrive from the form at `/quote`, newest first, titled by the person's name, with where the
  visitor came from. Each one is also emailed to the **public email in Site settings**, with reply-to set to the
  requester; if that email fails the request is still here. Nothing is sent to the requester: reply to every request
  yourself, including the ones you turn down. Set the status as you go (New, Contacted, Quoted, Won, Lost, or Declined
  for a request you turned down) and keep notes in the internal note, which the requester never sees. Nothing on the
  site reads the status. A request that came without the captcha is refused, so every one here passed it.
- **Invoices** are bills for agreed work. **Create New**, type who it bills (the name as it should read under "Bill
  to", and the email it goes to) and the line items: what was done and what it costs. **Time spent** on a line is your
  own record of the hours; a client is never shown it, in the email or on the page. Save, and the draft gets its number
  (`INV-1001`, counting up; a deleted draft leaves a gap, and no number is used twice). The **Preview** button opens
  the invoice as the client will see it, which only you, signed in, can do while it is a draft. Then the panel at the
  top of the form:
  - **Send…** asks first, then emails the invoice to the client with a link to its page. From that moment it is
    **fixed**: the form goes grey and nothing in it can be changed. It is due seven days after it is sent unless you
    set **Date due** before sending. Your name, the business name, the phone and the email are copied onto it from
    Site settings as they read then, so a later change there never alters a sent invoice; an invoice cannot be sent
    until **Your name** is filled in there.
  - **Send again…** emails the same invoice again, to the same address or one you correct. Use it when the panel says
    the email failed: the invoice is sent and its page is live either way.
  - **Record a payment…** is for money that arrived outside Stripe: a check, a bank transfer or cash, and the day it
    came. It marks the invoice paid, stops its page asking for payment and emails the client a receipt. When a client
    pays on the page, Stripe does all of that and you are emailed at the public email in Site settings. An invoice is
    paid in full or not at all, so a deposit is an invoice of its own.
  - **Cancel…** withdraws a sent invoice: its page stays and says so, nothing can be paid on it, and its number is
    never used again. A paid invoice cannot be cancelled. To correct a sent invoice, cancel it, press **Duplicate as a
    new draft**, fix the draft and send that: it has a number of its own.
  - **Promo Code** on a draft is a code you place for the client: it is taken when you send, and the client is offered
    no code field. Leave it empty and the client may enter one code where they pay.

  The **Status** column reads Draft, Sent, Overdue, Paid or Cancelled. Overdue is a sent invoice whose date due has
  passed: its page still takes payment, nothing is added to the total, and no reminder is sent. Chasing it is yours.
  Only a draft can be deleted. Refunds are made in the Stripe dashboard. If you are ever emailed "Check invoice…",
  Stripe collected an invoice in the same moment you recorded a payment on it or cancelled it: the email says what to
  refund.

- **Estimates** are what you expect a job to cost, sent before the work is agreed. They are written, previewed, sent,
  sent again, cancelled and duplicated exactly as invoices are, under numbers of their own (`EST-1001`). Nothing is
  owed on an estimate: it has no date due, takes no promo code and no payment, and its page says so. The client says
  yes to you, not to the site. Then press **Make an invoice from it**: a draft invoice opens with the estimate's lines
  and client, for you to edit down to the deposit, and again later for the balance. The estimate stays as it was sent.
- **The quote band** is the navy band under the packages on Home and Services; on Services the add-ons follow it. Its sentence is yours to edit on the
  page, in the block named Quote band: select words to make them bold. The two buttons and "or email us at" are fixed,
  and the phone number and email in it are the ones in Site settings. The Request a quote page is reached from this
  band; it is in neither the header nor the footer.
- **Audit capacity** (under Globals) is how many paid audits you take on at once. **Limit** starts at 5; **Right now**
  reads the live count ("3 of 5 slots taken. Audits are open."). While every slot is taken the audit form is closed:
  no request is stored, no fee is taken, the audit page shows a waitlist form in place of the audit form, and every
  link to the audit page, on every page, opens the same waitlist in a modal. Raise the limit, or set a paid request to
  Audit sent, Won or Lost, and audits open again on the next page load. Set the limit to 0 to close audits yourself.
  **Heading** and **Message** are what a visitor reads while audits are full. An unpaid request never holds a slot.
- **Waitlist entries** are who asked to hear when a slot opens: an email, a phone number if they left one, oldest
  first. Each new entry is also emailed to `AUDIT_NOTIFY_EMAIL`, with reply-to set to the visitor. Nothing is sent to
  the visitor, and nothing is sent when a slot opens: contact whoever you choose yourself, then set the entry to
  **Contacted**. The same email left again updates its Waiting entry instead of adding a second.
- **Promo codes** take a percent off the website audit or off an invoice. Any code that is switched on works on
  either, the one the site offers included: the on/off switch is the only control. Each code has a ladder (how many redemptions at what
  percent; after the last step it stays there), an on/off switch, and an **Offered on the site** flag: the one flagged
  code is what the "Request one" form on `/audit` emails to anyone who asks, and flagging another unflags it. The
  **Standing** column reads the live count ("4 redemptions, step 2 of 3: 20% off next"). A code is redeemed when an
  audit request is stored with it, paid or not, and the request's **Promo** group fixes the discount; deleting an
  unpaid request frees its slot. An invoice redeems one when you send it with a code placed on it, or when the client
  enters one on its page; cancelling the invoice frees that slot. The codes themselves are not in this repository:
  a code that works is a secret, so they are listed in a folder outside it, and the seed creates the listed codes
  once and never changes them ("Promo codes", under Local setup). `pnpm generate:promo-codes` draws new ones into
  that folder. `pnpm list:promo-codes` prints every code that is switched on,
  with its standing, whether it is the offered one, and its note. Code requests are emailed to `PROMO_NOTIFY_EMAIL`
  and kept nowhere else.
- **Contact messages** from the form at `/contact` are not kept in the admin. Each one is emailed to
  `CONTACT_NOTIFY_EMAIL` with reply-to set to the sender; that email is the only copy. The page lists the Site settings
  email and phone beside the form.
- **Globals**: **Site settings** (business name, your name for invoices and estimates, phone, the public email,
  town), **Header** (nav and the call to action),
  **Footer** (links, outside links, the legal line), **Pricing** (the six price settings, then the add-ons) and
  **Audit capacity** (the limit, and the wording while audits are full).

## Production setup

The site is built for Vercel (Pro), MongoDB Atlas, Vercel Blob, Resend and Cloudflare Turnstile. Set every variable
from `.env.example` in the Vercel project (Production and Preview) except `DEV_BLOB_READ_WRITE_TOKEN`. Add no Blob
variable by hand: connecting each store to its environment under its prefix creates that environment's token.

- **Vercel.** Import the repository; the build command is `pnpm run build`. `NEXT_PUBLIC_SERVER_URL` is the public
  origin (`https://www.braveneworg.com`); canonical URLs, the sitemap, Open Graph images and the preview links all use
  it. It must be the host Vercel serves, not one it redirects (`braveneworg.com` 308s to `www`): Payload allows
  cookie-authenticated writes only from that origin, so with the wrong host every save and delete in the admin fails
  with "You are not allowed to perform this action" while reads keep working.
  The build reads the database (`generateStaticParams`), so `DATABASE_URL` must be set for builds too.
  Vercel's Git integration never deploys this project: `vercel.json` sets `git.deploymentEnabled` to `false`, so a
  pull request gets no preview deployment and a merge to `main` does not build on its own. Production is deployed by
  the `deploy` job in `.github/workflows/ci.yml`, which runs only for a push to `main` and only after the
  `All CI jobs passed` check passed on that commit; it runs `vercel deploy --prod --no-wait`, which uploads the checkout and
  lets Vercel build it with the project's Production environment, then asks for the deployment's state until production
  serves it, and fails with Vercel's reason if the deployment is blocked, canceled or broken. Nothing from that environment is copied to GitHub: the
  end-to-end run uses CI's own throwaway MongoDB. Add three repository Actions secrets: `VERCEL_TOKEN` (Vercel
  Account → Tokens, scoped to the team), `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` (both in `.vercel/project.json`
  after `vercel link`, or in the project's Settings → General). Until they exist the `deploy` job fails on `main`;
  pull requests are unaffected, because the required check is `All CI jobs passed`, which does not wait for the
  deploy. Never make a Vercel deployment check a required status on the ruleset: a pull request never produces one. A branch that needs a preview gets one by hand
  with `vercel deploy` from a linked checkout. `vercel.json.spec.ts` and `scripts/ci-workflow.spec.ts` pin all of
  this.
- **Logs.** Vercel drains the site's logs to Axiom, which keeps them 30 days and emails on an error line.
  [`docs/axiom-setup.md`](docs/axiom-setup.md) has the account, the drain, the email monitor and a test.
- **MongoDB Atlas.** Create a cluster and a database user, allow Vercel's egress (or `0.0.0.0/0` with a strong
  password), and set `DATABASE_URL` to the `mongodb+srv://` connection string. Run `pnpm seed` once against it from a
  machine whose `.env` points there.
- **Vercel Blob.** Each environment has its own Blob store with **Public** access, created in the Vercel project's
  **Storage** tab. A private store will not work: the site links to the files directly, so every image would fail to
  load. Each store is connected to its one environment under a custom prefix, and Vercel injects the prefixed token:
  `BLOB_PROD_READ_WRITE_TOKEN` in Production, `PREVIEW_BLOB_READ_WRITE_TOKEN` in Preview and
  `DEV_BLOB_READ_WRITE_TOKEN` in Development (to get it locally, link the checkout with `vercel link`, then run
  `vercel env pull`). `src/lib/blob-token.ts` picks the one for `VERCEL_ENV` and ignores the others; an unknown
  `VERCEL_ENV` gets none. Renaming a store connection in Vercel means changing that file. Do not copy a token by hand: a
  token for another store makes the CSP, `remotePatterns` and uploads disagree. Uploads go from the browser straight to
  the store and are public on its CDN under `/media/`, cached for a year (every upload gets its own folder, so a file
  never changes in place). The store's origin, read from the token, is allowed in the
  CSP `img-src` and in `next/image`'s `remotePatterns`. `remotePatterns` is fixed at build time, so after swapping the
  store, redeploy. Without a token (local work, CI) uploads are written to `media/` on disk and served through
  `/api/media/file/`. Those stay local: do not copy local media documents into the production database, because with a
  token they would point at Blob, where the files are not. Upload images again in the production `/admin`.
  When `VERCEL` is set, as it is in a file `vercel env pull` wrote, Payload says so at start-up: "Collections with
  uploads enabled require a storage adapter when deploying to Vercel. Collection(s) without storage adapters: media."
  On a deployment that is a fault: the environment has lost its token. On your own machine it means the token for
  the file's `VERCEL_ENV` is missing or empty, and anything uploaded in the local admin stays in `media/`, whichever
  database the file names. Pull the variables again, or leave it if disk is what you want there.
  The other way round is supported for reading: a local checkout pointed at a database whose media documents carry
  another environment's Blob URLs lists that store's id in `EXTRA_MEDIA_BLOB_STORES` (comma-separated; the id is the
  first label of the image host), and `next/image` shows those uploads without that store's token. Restart
  `pnpm run dev` after changing it. Leave it empty in Vercel.
- **Resend.** Verify the sending domain, create an API key, and set `RESEND_API_KEY`, `EMAIL_FROM`
  (`Brave New Org <audits@your-domain>`), `AUDIT_NOTIFY_EMAIL` (where paid audits and waitlist entries go),
  `CONTACT_NOTIFY_EMAIL` (where contact messages go; the email is their only copy) and `PROMO_NOTIFY_EMAIL` (where
  promo code requests go; the email is their only copy). Every email fetches its logo from
  `NEXT_PUBLIC_SERVER_URL/imgs/email-logo.png`, so the origin must be the one the site serves. The admin's own emails
  (the password reset from `/admin/forgot`) go out with the same key, from `admin@braveneworg.com`
  (`src/lib/payload-email.ts`), so that address has to be on the verified domain. After the first deploy, ask for a
  reset once to see it arrive.
- **Turnstile.** Add a site in the Cloudflare dashboard for the production hostname (managed mode) and set
  `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`.
- **Stripe.** Live keys in `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, and a live webhook endpoint at
  `https://www.braveneworg.com/api/stripe/webhook` for `checkout.session.completed` and
  `checkout.session.async_payment_succeeded`, whose signing secret goes in `STRIPE_WEBHOOK_SECRET`. Preview uses test
  keys. [`docs/stripe-setup.md`](docs/stripe-setup.md) walks through the account, the dashboard settings, the CLI for
  local webhooks and the first live payment.
- **Analytics.** Both kinds are off until a variable turns them on, and the site makes no analytics request without one.
  Set `NEXT_PUBLIC_ANALYTICS=vercel` for Vercel Analytics, which sets no cookie; any other value leaves it off.
- **Google Analytics.** Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` to the GA4 measurement ID (`G-…`) and deploy: the value is
  read at build time, so a change needs a new deployment. Any other value, a Tag Manager ID included, leaves it off.
  1. Create the property and a web data stream for `https://www.braveneworg.com`
     ([Google's steps](https://support.google.com/analytics/answer/9304153)), leaving enhanced measurement on.
  2. In **Admin**, under **Data collection and modification**, click **Data streams**, click the stream, and copy the
     **Measurement ID** under **Stream details** ([Google's steps](https://support.google.com/analytics/answer/9539598)).
  3. Add it to the Vercel project's Production environment and deploy.
  4. Open the site, press **Allow** in the banner, click through to a second page, and watch the **Realtime** report.
     Google says data collection may take up to 30 minutes to begin. Both pages should be counted. If only the first
     is, the stream's page view option is not sending on browser-history events: the site moves between pages without
     a full load, and counts on that option
     ([enhanced measurement](https://support.google.com/analytics/answer/9216061)).

  With an ID set, a first visit meets a banner asking to count the visit. Until the visitor presses **Allow**, nothing
  is requested from Google and no cookie is set; **No thanks** is remembered the same way, in the browser's local
  storage. The footer gains **Cookie settings**, which asks again; taking a yes back switches the tag off, deletes its
  cookies and loads the page again without it. Advertising storage stays denied whatever the visitor answers, so do
  not link the property to Google Ads or turn on Google signals without changing the banner and the privacy policy
  first. The CSP names Google's hosts only while an ID is set.

- **Sentry.** Off until `NEXT_PUBLIC_SENTRY_DSN` holds the project's DSN; with `SENTRY_ORG`, `SENTRY_PROJECT` and
  `SENTRY_AUTH_TOKEN` on the Production environment, the deploy's build also uploads source maps. Built for the free
  Developer plan: errors only, and a masked replay only of a session that met one.
  The owner keeps the steps in Sentry and Vercel outside the repository. One setting is named here because the privacy
  policy promises it: the project's Settings > Security & Privacy > **Prevent Storing of IP Addresses** must be on.

- **Key events.** For a visitor who allowed analytics the site sends Google Analytics ten events of its own, listed in
  `src/lib/key-events.ts`. Sending an event does not make it a key event: mark each name below as one, once, in the
  Analytics console. An event carries its name and nothing a visitor typed; `audit_payment` also carries the amount
  paid (`value`, with `currency` `USD`).

  | Event                  | Sent when                                                |
  | ---------------------- | -------------------------------------------------------- |
  | `phone_call_click`     | a phone number is pressed, anywhere on the site          |
  | `email_click`          | an email address is pressed, anywhere on the site        |
  | `audit_cta_click`      | a link to the audit page is pressed                      |
  | `quote_cta_click`      | a link to the quote page is pressed                      |
  | `audit_request_submit` | the audit form is sent and the request is stored         |
  | `audit_payment`        | the audit fee is paid on the site and Stripe confirms it |
  | `quote_request_submit` | the quote form is sent and the request is stored         |
  | `contact_form_submit`  | the contact form is sent and the message is emailed      |
  | `waitlist_signup`      | the waitlist form is sent and the entry is stored        |
  | `promo_code_request`   | the request-a-code form is sent and the code is emailed  |

  The four presses are counted on every press. The five forms are counted when the server accepts the form, not when
  the button is pressed, so a form refused for a missing field counts as nothing. To mark them
  ([Google's steps](https://support.google.com/analytics/answer/13128484), which this follows):
  1. On the live site, press **Allow** in the banner and set an event off: press the phone number, say. Realtime
     shows it within a few minutes.
  2. In **Admin**, under **Data display**, click **Events**. Find the event in the **Recent events** tab and click
     the star icon next to it. That marks it as a key event.
  3. An event that has not been sent yet can be marked ahead of time: click **+ Create event**, enter the name
     exactly as written above (names are case sensitive), click the toggle next to **Mark as key event**, choose
     **Once per event** as the **Counting method**, and click **Create**. The form also asks for a **Default key
     event value** ([Google's page on it](https://support.google.com/analytics/answer/13749237)), which is the
     owner's to choose: the site sends an amount with `audit_payment` and with no other event.

  Google says a new key event can take up to 24 hours to show in standard reports, and that marking one does not
  change data collected before. A standard property may mark 30 events; these are ten. Names are a contract with
  the console: an event renamed in the code is an unmarked event until it is marked again.

- **Preview.** Set `PREVIEW_SECRET` to a long random string. Only the admin ever sees it, in the preview links, and
  `/api/preview` also requires a signed-in admin session, so a leaked link alone never turns on draft mode.

### Launch checklist

The site is open to search engines, and one constant holds it there: `SITE_INDEXABLE` in `src/lib/seo/indexing.ts`,
which is `true` (opened 2026-11-21). While it is:

- `robots.txt` lets crawlers into every public page (not into `/admin`, `/api` or `/styleguide`) and names the
  sitemap (`src/app/robots.ts`);
- every page says `index, follow` in its robots tag (the `metadata` in `src/app/(frontend)/layout.tsx`);
- no response carries an `X-Robots-Tag` header (`next.config.ts`).

While it was `false`, `robots.txt` kept every crawler out of every path (`Disallow: /`) and named no sitemap, every
page said `noindex, nofollow`, and every response carried `X-Robots-Tag: noindex, nofollow`. Refusing the crawl as
well as the index was the owner's decision (2026-11-21). Its price: a crawler that keeps out never reads a page's
`noindex`, so a search engine may still list the bare address of a page another site links to, with no title or
description, and a link-preview crawler that obeys `robots.txt` shows no card.

`src/lib/seo/indexing.spec.ts` pins the constant, and `e2e/search-result.spec.ts` reads the tag and the header off
every sitemap route, and `robots.txt`, in whichever state the constant is in. To switch it (closing the site again is
the same steps with `false`, `Disallow: /`, `noindex, nofollow` and the header present):

1. In a pull request of its own, set `SITE_INDEXABLE` and change the pin in `src/lib/seo/indexing.spec.ts` to match.
   Nothing else changes in code. Update the sentence about it in `src/lib/AGENTS.md` ("Security headers") and the
   paragraphs above.
2. Merge it, which deploys to Production.
3. After opening, on the production domain, `https://www.braveneworg.com/robots.txt` should read `Allow: /`. View the source of `/`
   and one other page: the `<meta name="robots"` tag should read `index, follow`, and the response headers should
   carry no `X-Robots-Tag` (`curl -sI https://www.braveneworg.com/`).
4. Run the performance check below on the production domain. Lighthouse's SEO score should now be 1.

A page that is one person's alone (the pay page, the login challenge), the 404 and the styleguide say `noindex` for
themselves in either state.

## Decisions log

- **Invoices and estimates are written, sent and paid on the site, not through Stripe Invoicing.** The owner's
  decisions (2026-11-22), fifteen put and answered in one session, then a summary and eight defaults confirmed
  before anything was built. Stripe Invoicing was put first and declined, for four things it cannot do: invoices
  written in this admin, emails in the site's own shell, Turnstile in front of the pay button, and the site's promo
  codes on an invoice ([ADR 0003](docs/adr/0003-invoicing-in-the-site-over-stripe-invoicing.md) has what that costs).
  A document is a draft, then sent, then paid or cancelled; an estimate is never paid. It is fixed once sent, and
  corrected only by cancelling it and sending a new one under a new number. An invoice is paid in full or not at all.
  It becomes paid when Stripe collects it or when the owner records a payment that arrived another way, and the client
  is emailed a receipt either way. Overdue is worked out from the date due and never stored; no reminder is sent and
  nothing is added. The client's name and email are typed on the document: there is no client list. Time spent is the
  owner's record and is never shown to a client, because the business plan has no hourly work on this brand. The
  eight defaults: no tax line; no PDF, the page prints cleanly; Send asks first and a draft can be previewed as the
  client will see it; Turnstile is verified when the pay button is pressed, before a Checkout Session is opened, and
  Apply is rate-limited; payment is the embedded checkout on the invoice page; a draft has no public page, and the
  pages are out of the sitemap and `noindex`; the privacy policy says what an invoice holds; both number runs start at
  1001, the owner having sent no numbered invoice before. **One risk the owner accepted against the recommendation:**
  any promo code that is switched on, the one the site hands to anyone included, takes its percent off any invoice.
  The switch on a code is the only control; there is no cap and no "invoice codes only" flag. Calls made while
  building, none of them asked: two collections with a number run each; duplicating a cancelled invoice carries over
  a code the owner had placed but not one the client had entered; an invoice is made from a sent estimate only; a
  recorded payment cannot be dated in the future; and when Stripe collects an invoice in the same moment the owner
  records a payment on it or cancels it, the invoice is left as the owner made it and the owner is emailed what to
  refund.
- **A quote request from anyone, answered by hand.** The owner's decisions (2026-11-22). A visitor a package does not
  fit says what they want at `/quote`: first and last name, email, an optional phone and existing website, and a
  message of up to 1,500 words, counted as they type and never cut short. Anyone may send one, whatever they ask for;
  the owner replies to every request, declines what is off the menu or takes it at their discretion, and the site
  redirects no one. The request is stored first (**Quote requests**), then emailed to the public email in Site
  settings, so no new variable is needed; a failed email is logged and the visitor is still thanked. The site sends the
  requester nothing, and the copy promises "soon" and no reply time, since the owner has committed to none. A request
  without the captcha is refused, as a contact message is. The way to the page is the quote band under the packages on
  Home and Services; the page is in the sitemap and in neither the header nor the footer. Two things the owner was told
  and accepted: nothing measures whether the quote form adds leads or takes them from the paid audit, and no reply
  time is promised.
- **Ten key events, counted where the conversion happens.** The owner asked (2026-11-25) for the site's conversions
  to be sent to Google Analytics as events, for clicks and taps, ten at most, to be marked as key events in the
  console by hand. Four are a press on a link: a phone number, an email address, a link to the audit page, a link to
  the quote page, wherever one is drawn. Five are a form, and one is the audit fee. Three choices here were made
  without the owner and are theirs to change. A form is counted when the server accepts it, not when its button is
  pressed: a press on "Send message" over an empty field is no lead, and a count of presses would say it was. The
  payment is `audit_payment`, with the amount, and not Google's `purchase`: Google asks for a transaction ID on every
  `purchase`, and the only ID the browser holds is the pay token, which is not handed to a third party. It is sent
  for a payment made and confirmed on the page, so a requester who returns to a paid page is not counted twice. And
  the tenth event is the promo code request, over a press on the pay button, since the first leaves an email address
  behind and the second sits between two events already counted. The invoice and estimate pages send the same four
  presses as any page, and no event of their own. Events are sent only for a visitor who allowed analytics, so every
  count is of those visitors alone. The privacy policy says what is recorded.
- **Where a link opens is read from its address.** The owner asked (2026-11-21) for every link to another site to
  show that it opens in a new tab. A link to a web address on another host (an "outside link") always opens a new tab,
  ends in one up-right arrow, shows "Opens in a new tab" in a bubble under a pointer or on keyboard focus, and says so
  to a screen reader; no other link opens a new tab. The editor's "Open in new tab" box is gone from the rich text
  link drawer, since it could only disagree with the rule, and what it stored on older links is left in the database
  and not read. Outside links carry `rel="noopener"` and send the referrer (no `noreferrer`), so the sites linked can
  see the visit came from here; the live site link alone keeps `nofollow`. An address typed as `http://` in rich text
  is an outside link too. A touch screen gets the arrow without the bubble.
- **Prices are set once, in Pricing, and copy names them by token.** The owner asked (2026-11-15) for one place to
  change the audit, package and Care Plan prices and have the content follow. The six numbers are fields on the
  **Pricing** global; copy holds a price token such as `{{auditPrice}}`, and the repositories write the current price
  over it as they read, so pages, feeds, metadata and JSON-LD cannot show a stale price. The alternatives were worse:
  prices on each service left every other mention (the audit page, the home page note, a post) to be found and retyped,
  and prices computed in code would have fixed the wording around each number. Consequences: the Services
  `startingPrice` field is gone, and the JSON-LD offer is the lowest dollar amount in the displayed price; the audit's
  charge is the `auditPrice` setting; every cached read carries the `pricing` tag, so a saved price shows on the next
  load; and the seed never writes the six settings, which start at the business plan's prices (`PLAN_PRICES`), so a
  re-seed cannot undo a price change. `e2e/pricing.spec.ts` changes a price in the admin API and reads it off the page.
- **Payload 3, not 4.** Payload 4 is in beta. Payload 3.97 installs into this repository's toolchain; there is no
  `create-payload-app` scaffold.
- **CSP and caching instead of static pages with ISR.** `src/proxy.ts` sends a strict, nonce-based
  Content-Security-Policy, and a nonce only works on a page rendered for its request, so every page renders per request.
  Content stays fast because every Payload read goes through a repository that caches it and tags it per collection or
  global. Hooks on each collection expire those tags when something is published, so a change shows on the next load
  without a rebuild. `/admin` and `/api` keep Payload's own scripts and get only the baseline security headers.
- **Framing, HSTS and the admin cookie.** Pages send `frame-ancestors 'self'` rather than `'none'`, because the
  admin's Live Preview pane frames them from the same origin; no other site may frame them, and `/admin` gets the same
  rule. HSTS is `max-age=63072000` for this host only: add `includeSubDomains` (and, after that, `preload`) once every
  subdomain is confirmed to serve HTTPS, since both are hard to undo. The admin session cookie is `Secure` in
  production (Payload's default is not) and `SameSite=Lax`.
- **Caching API.** `'use cache'` with `cacheTag` and `cacheLife('days')`, on with `cacheComponents: true` in
  `next.config.ts`. Confirmed against `node_modules/next/dist/docs/01-app/01-getting-started/08-caching.md`, the
  `use-cache`, `cacheTag` and `cacheLife` references, and `05-config/01-next-config-js/cacheComponents.md`. Hooks call
  `revalidateTag(tag, { expire: 0 })` (`04-functions/revalidateTag.md`) so the first reload after a publish is fresh,
  not stale-while-revalidate. Draft reads skip the cache. The frontend root layout sets `instant = false` so it may
  block on request data (`02-route-segment-config/instant.md`); the CSP guide notes that Partial Prerendering cannot
  carry a nonce.
- **Blocking metadata.** `htmlLimitedBots: /.*/` in `next.config.ts`. Streamed metadata starts the response before a
  page can call `notFound()`, which turned every 404 into a 200 with `noindex`. Every page already blocks on the same
  cached reads, so blocking metadata costs nothing.
- **Rate limiting is per server instance.** `RateLimiter` is an in-memory sliding window (5 requests per IP per 10
  minutes). On Vercel each instance keeps its own count, so it slows a single sender rather than enforcing a global
  cap. Turnstile is the primary guard against automated submissions. A shared store (Redis, KV) is out of scope. The
  limiter keys on the first `x-forwarded-for` address, which is only trustworthy behind Vercel or another proxy that
  overwrites that header; self-hosted without one, a sender can change it on every request.
- **Requests without a captcha token are kept.** With JavaScript off the Turnstile widget never runs, so the form posts
  with no token. Such a request is accepted only if the honeypot is empty and the rate limit passes, and it is stored
  with status `new` and the internal note `captcha: not verified (no-JS submit)` so the owner can judge it. A token that
  is present and fails is always refused. Nobody is emailed about it, verified or not: since 2026-11-18 a request
  sends no email until it is paid (see "A request sends no email until it is paid" below), so the note in the admin is
  the only flag.
- **Contact messages are email-only, and refused without a captcha.** The owner's decision: a message from `/contact`
  is delivered to `CONTACT_NOTIFY_EMAIL` and kept nowhere else, so there is no collection, no admin workflow and no
  stored copy. Three things follow. A failed send is reported to the visitor honestly ("your message was not sent",
  with the public email and phone as the way around it) and the message is logged through `logger` (`src/lib/logger.ts`), since
  there is no record to fall back on. A submission without a Turnstile token (JavaScript off) is refused, unlike an
  audit request, because nothing is stored for the owner to judge later and the inbox would be open to scripts. And
  the sender gets no confirmation email: the business plan makes no contact promise to print, and an auto-reply with
  no promise is one more branded email a script could aim at a stranger. The public address shown on the page (and in
  the footer) is Site settings' email; the delivery address is never shown.
- **The admin login sits behind a Turnstile challenge.** `src/proxy.ts` sends `/admin/login` to `/login-challenge`
  until the browser holds a pass. The login itself is refused without one inside Payload, by a hook on the Users
  collection's login operation, so it holds for `POST /api/users/login`, for the `loginUser` mutation at
  `/api/graphql` and for any other route to a login (until 2026-11-11 only the REST path was matched, in the proxy,
  and GraphQL went around it). The challenge page shows the
  Turnstile widget; a token Cloudflare accepts earns a pass (an HMAC over an expiry, signed with `PAYLOAD_SECRET`,
  httpOnly, SameSite=Lax, ten minutes) and a redirect to the login; a token it rejects lands on
  `/login-challenge/failed`, which autoplays the official "Never Gonna Give You Up" from YouTube's cookie-free host
  with a "Try logging in again" link at the top. The video is never hosted here; the player and the browser cache it.
  Automation with no browser session sends a fresh token in `x-turnstile-token` instead (`e2e/admin.ts`), which the
  hook verifies with Cloudflare; the published test secret accepts anything. Both Turnstile variables are therefore
  required for anyone to log in to the admin.
- **The admin sends its own email through Resend, from `admin@braveneworg.com`.** The owner asked for both
  (2026-11-11). Payload had no email adapter, so "Forgot password?" in the admin sent nothing. It now uses
  `@payloadcms/email-resend` with the key the site's emails use; the sender is a constant, not a variable, because it
  is the same in every environment, while the lead emails keep `EMAIL_FROM`. A reset can be asked for by anyone who
  knows an admin's address and each one counts against the Resend allowance the lead emails share, so Payload sends
  one per user per hour (its default is one per 15 seconds), which is as long as the link lasts.
- **The $250 is taken on the site, after the request, with Stripe Embedded Checkout in a modal.** The owner's
  decisions (2026-11-08): the form stores the request first and the thank-you offers "Pay $250 to confirm", so every
  lead is kept and the payment is what turns an Audit Request into a Paid Audit; the two-business-day promise runs from
  payment; Embedded Checkout rather than Stripe's hosted page (recommended and declined, see
  [`docs/adr/0001-embedded-checkout-over-hosted.md`](docs/adr/0001-embedded-checkout-over-hosted.md)); the
  `checkout.session.completed` webhook is the only writer of payment state and the browser only reads; payment is a
  group on the request, not a status, so the pipeline still works for an unpaid lead; the charge reads the audit
  price in **Pricing** (the Website Audit service's starting price until 2026-11-15); two Resend emails, both at the
  payment (the requester and the owner), plus Stripe's receipt; every payment creates a Stripe
  Customer
  for the Care Plan subscriptions to come. Stripe Tax is off pending the owner's accountant. Setup is in
  [`docs/stripe-setup.md`](docs/stripe-setup.md).
- **Audits have a capacity, and a waitlist while they are full.** The owner's decisions (2026-11-18), each asked and
  answered. The owner can only do so many audits at once, so the **Audit capacity** global holds a limit (5 to start;
  0 closes audits). An **audit slot** is held by a Paid Audit whose status is New or Contacted; the existing statuses
  Audit sent, Won and Lost free it, with no new field. Unpaid and unverified requests hold none, so junk cannot close
  the form. While every slot is held nothing new is stored: the audit form refuses, the pay step refuses an unpaid
  request and takes no fee, the audit page shows the waitlist in place of the form, and every link to the audit page
  opens the waitlist in a modal with the address unchanged. A waitlist entry is an email and an optional phone, kept
  in the admin and emailed to `AUDIT_NOTIFY_EMAIL`; the stored entry is the truth, so a failed email is logged and the
  visitor still succeeds. The visitor is sent nothing, and reopening is by hand: entries are Waiting or Contacted and
  the owner contacts whoever they choose. Two defaults were chosen, not asked: the waitlist form refuses a submission
  without a Turnstile token, as the contact and request-a-code forms do, and the same email left again updates its
  Waiting entry. What the decisions accept: the limit is soft by one, because a card form already on a screen when
  the last slot goes is not recalled; an open tab keeps the answer it loaded with, since a layout is not rendered
  again on a client navigation (a stale "open" link goes to the audit page, which shows the full state itself, and a
  stale "full" modal still stores its entry); without JavaScript the links go to the audit page, and the waitlist
  form there is refused with the phone number in its message; and Paid Audits already in the database with status New
  or Contacted count from the first deploy. How it is built: the rule is one pure module
  (`src/lib/audit-capacity.ts`); pages ask a cached read under the `audit-capacity` tag
  (`AuditCapacityService.full`), which the hooks on the global and on audit requests expire only when the count
  moves; the form's action and `startAuditCheckout` ask fresh (`fullNow`), so a stale page can store nothing. The
  cached read lives for hours, not days, because Payload runs change hooks before its transaction commits and a read
  in that gap can cache the old count again. The modal is a client island the layout renders only while audits are
  full (`AuditsFullIntercept`): a capture-phase click listener, so the links stay plain links.
  `e2e/audits-full.spec.ts` holds all of it against the built site.
- **A request sends no email until it is paid.** Two decisions by the owner on 2026-11-18, each against the
  recommendation. First, no link to pay is emailed to the requester: paying happens in the browser, in the visit that
  sent the request, and the thank-you says "Pay on this page: we don't email a link." Second, no "not paid yet" email
  is sent to the owner either: the owner is emailed when an audit is paid, and when someone joins the waitlist, and at
  no other time. So an unpaid request emails no one; the requester's first email is the paid confirmation, and the
  owner's is "Paid: record the video", which now carries what the requester wrote and the promo code the request was
  stored with, since it is all the owner is told. The pay page (`/audit/pay/<token>`) stays, as the pay button's target
  without JavaScript and as Stripe's return URL. What it costs: a requester who leaves before paying has no way back
  and fills in the form again, and with a promo code that takes a second redemption (ADR 0002) unless the owner
  deletes the first unpaid request. An abandoned request is not followed up: it does not hold an audit slot, and it
  stays in the admin as Unpaid, where the owner sees it only by looking. A request sent with JavaScript off is kept
  the same way and cannot be paid from that browser, so it too is seen only in the admin.
- **Every audit costs $250; there are no free audits.** The owner's decision (2026-11-08), replacing an earlier
  "free for outreach" answer. The plan's pricing row says "$250", so the audit price in **Pricing** starts at 250
  and the Website Audit package reads it; the JSON-LD offer on `/services/website-audit` is that $250. The site's call to
  action is "Request a website audit" (header, footer, heroes, banners, the audit page and its form button), never
  "Get a free website audit", and the audit page says "A website audit is $250." Change the price under **Pricing**
  and the labels under **Header**, **Footer** and **Pages** in `/admin`; the form button and the banner on routes with
  no CMS page (`src/lib/audit-cta.ts`) are in code.
- **Promo codes are redeemed when the request is stored, not when it is paid.** The owner's decisions (2026-11-11):
  a code runs its own ladder and then stays at the last step's percent until switched off, so the on/off switch is
  the only way a code ends; what a code looks like and what each kind gives are the owner's and, since the repository
  became public (2026-11-28), no part of it: the site checks a code's outline only (`PROMO_CODE_SHAPES`, "Promo
  codes" under Local setup); the redemption count is derived
  from the audit requests holding the code, never stored; the Checkout Session keeps the full-price line and takes the
  percent through one Stripe coupon per percent, made by the code on first use; the "Request one" modal emails the one
  code flagged offered on the site, goes through the lead gate with the contact form's refuse policy, and is kept
  nowhere; every email wears one branded shell. Why submission and not payment:
  [`docs/adr/0002-count-redemptions-at-submission.md`](docs/adr/0002-count-redemptions-at-submission.md).
- **Media on Vercel Blob with public URLs.** The owner chose Vercel Pro hosting and Vercel Blob for uploads, with
  `disablePayloadAccessControl` so images come straight from Blob's CDN with no function in the path (media is public
  anyway). `clientUploads` sends the original from the browser to Blob, past Vercel's 4.5 MB request body limit; Payload
  still makes the sizes. The store's origin is derived from the token (`src/lib/blob-origin.ts`) rather than allowing
  `*.public.blob.vercel-storage.com`, which would let `/_next/image` optimise any Vercel user's store.
  `alwaysInsertFields` keeps the media schema and `src/payload-types.ts` the same with or without a token. This
  replaced S3.
- **One Blob token per environment.** The owner connected a store to each environment with its own prefix, and asked
  that the code read `DEV_BLOB_READ_WRITE_TOKEN`, `BLOB_PROD_READ_WRITE_TOKEN` or `PREVIEW_BLOB_READ_WRITE_TOKEN`
  depending on the environment. `src/lib/blob-token.ts` maps `VERCEL_ENV` (`development` or unset, `preview`,
  `production`) to one of them, so a deployment can never write into another environment's store. An empty token or an
  unknown environment falls back to disk. CI sets none of the three.
- **Server actions live in `src/lib/actions/`**, not the brief's `src/actions/`, to match `src/lib/AGENTS.md` and the
  oxlint rule that bans `console` there (logging goes through `logger`, `src/lib/logger.ts`).
- **Server logging is winston.** The owner's choice (2026-11-26) over Payload's own logger. `src/lib/logger.ts` writes
  one JSON line per call through the console method of its level (an error by `console.error`), and hands every error
  line's message and Error to the reporter Sentry sets with `reportErrorsTo`. Vercel drains the lines to Axiom, which
  keeps them 30 days and emails on an error (`docs/axiom-setup.md`). Payload's own messages and the scripts in
  `scripts/` stay on Payload's logger, since its config takes no winston one.
- **No component library.** The primitives in `src/components/ui` cover what the site needs; shadcn/ui, Radix and MUI
  are not used.
- **Zod parses without eval.** `z.config({ jitless: true })` in `src/lib/validation/audit-request.ts`: Zod's
  eval probe tripped the CSP on every page.
- **`robots.ts` lives at the app root.** `robots.txt` must come from the root of `app/`, not a route group; the sitemap
  works inside `(frontend)`.
- **Flexible prices, with financing.** The owner's decision (2026-11-10), entered in the admin first and then written
  into the plan: each project is scoped from its published starting price, the payment schedule is agreed in the
  proposal (50% to schedule and 50% at launch by default), and instalments are paid directly to Brave New Org, LLC, with no
  third-party lender. "Fixed prices" is no longer the offer; "no hourly work" still is.
- **"Brave New Org, LLC" everywhere but the header.** The owner's decision (2026-11-11): the business is named with
  ", LLC" wherever it is mentioned (titles, cards, the feed, the JSON-LD, emails, the footer, the seed, and the privacy
  policy and terms), and the header's logo and brand stay "Brave New Org".
  `scripts/legal-name.spec.ts` scans `src/` for a mention without it. The one exception is the sender name in
  `EMAIL_FROM`: Resend documents `Name <address>` and nothing about a comma in the name, so it stays "Brave New Org"
  until a test send proves the longer form is accepted.
- **The owner's own wording is mirrored as it stands.** The owner's decision (2026-11-22): the seed adds no ", LLC" to
  a sentence the owner wrote in the admin. Three name the business without it: the About page's heading, a sentence
  of the accessibility article (and its excerpt), and the opening of Wake Forest's copy. The spec lists them
  (`OWNER_WORDING`) and lets them through in `src/seed/` only; everything written in this repository keeps the rule
  above.
- **The privacy policy and the terms are standard prose, not an attorney's draft.** Written on 2026-11-16 at the
  owner's request (`src/seed/legal.ts`), naming the business "Brave New Org, LLC". The privacy policy was written
  from what the code does: the audit form, a quote request (since 2026-11-22) and a waitlist entry are stored, the
  contact form and the promo code request are email only, the
  IP address is used and not kept, Stripe takes the card, and the site sets no cookie for a visitor. Google
  Analytics, added the same day, runs only for a visitor who allows it, and the policy says which cookies it sets and
  how to take the permission back. Four terms are
  defaults chosen for the owner to confirm or change, since the business plan is silent on them: an audit is refunded
  in full if it cannot be delivered or is cancelled before work begins, and not after delivery; North Carolina law
  and the courts in Wake County; no arbitration clause; liability capped at what the visitor paid for the audit. The
  terms state no price and leave every project to its signed proposal. Both documents give the email and phone from
  Site settings and no mailing address, which the owner has not supplied.

## Owner-supplied placeholders

These are marked `TODO` in the code and stay placeholders until the owner supplies them: NCPS numbers and
testimonial, what mkelley33.com and Fake Four needed and their numbers (those two case studies hold only the plan's
sentences and what each site itself shows), the insurance line in the footer (the footer global's `legal`), a
mailing address for the privacy policy and terms, "who it's for" on each package, the financing terms (the longest instalment term and
whether a fee applies, marked "Owner to set" in the plan), and every credential above. The design also tags one
package "Most chosen"; the plan does not say which, so a service's `highlight` field stays empty until it is true.

Already supplied and seeded from the owner's admin edits: the phone number in Site settings, the About hero (its heading and the line under it, the LinkedIn
and mkelley33.com links, the Fake Four screenshot), the six town pages (headline, intro, heading, copy, search title
and description, mirrored on 2026-11-21), the Services hero (eyebrow, subheading and the mkelley33.com screenshot), the home packages heading
and the headshot in `src/seed/media/`. Every hero that shows a phone screenshot is seeded with its case study
above the frame and the pictured site below it, so the Services and About screenshots each have a case study
(`mkelley33`, `fake-four-inc`) beside the NCPS one. The Fake Four desktop screenshot on the Work
page (`fakefourrecords-desktop-2.webp`) is the owner's upload too, mirrored on 2026-11-15: replace it by uploading
another to the case study's "Desktop Image" field in the admin.

The two screenshots of ncpsweb.com (the phone one in the home hero and on the case study, the desktop one on the
Work page) are captures of the live site, taken on 2026-11-30 after its redesign: the home page above the fold,
cookie banner declined, at 390 × 780 on a 3× screen (1170 × 2340, the phone frame's shape) and at 1440 × 900 (the
browser window's). The seed uploads a file only when no Media document has its name, so a new capture goes in under
a new file name (`ncpsweb-phone-<date>.png`, `ncpsweb-desktop-<date>.webp`) and reaches the live site with the
next re-seed ("Seeding the live database"). The phone capture is a palette PNG, which Payload stores as it is; a
WebP upload is re-encoded at Payload's own quality whatever is sent, which is why the desktop capture, a
photograph in part, is a plain WebP and no larger than it needs to be.

The two screenshots of mkelley33.com (the phone one in the Services hero and on the case study, the desktop one on
the Work page) are captures of the live site too, taken the same day and the same way, in the site's dark scheme
once the line it types has finished. They replace the owner's uploads and keep the alt text the owner wrote. Both
show the headshot, a photograph, so both are WebP. Their names put the day before the word
(`mkelley33-<date>-phone.webp`, `mkelley33-<date>-desktop.webp`): when a name is taken, Payload adds one to the
number it ends in, and a name that ends in its day comes back as the day after.

## Scripts

### Development

| Script                         | What it does                                                  |
| ------------------------------ | ------------------------------------------------------------- |
| `pnpm run dev`                 | Dev server with Turbopack                                     |
| `pnpm run build`               | Production build (webpack); needs the database                |
| `pnpm run start`               | Serve the production build                                    |
| `pnpm seed`                    | Load the business-plan content into the database (idempotent) |
| `pnpm list:promo-codes`        | List the promo codes that are switched on, with standing      |
| `pnpm generate:promo-codes`    | Draw new promo codes into the lists folder, as a new version  |
| `pnpm run stripe:listen`       | Forward Stripe's sandbox webhooks to the dev server           |
| `pnpm run generate:types`      | Regenerate `src/payload-types.ts` after a collection change   |
| `pnpm run generate:importmap`  | Regenerate the admin import map after adding admin components |
| `pnpm run payload`             | The Payload CLI                                               |
| `pnpm run typegen`             | Generate `.next/types` without starting a server or build     |
| `pnpm license:headers`         | Add the MPL 2.0 notice to every file that lacks it            |
| `pnpm backup:db`               | Gzipped `mongodump` archive of the database `.env` names      |
| `pnpm backup:media`            | `.tar.gz` of every file in the production Blob store          |
| `pnpm restore:db <archive>`    | `mongorestore --drop` into the database `.env` names          |
| `pnpm restore:media <archive>` | Upload an archive's files into the production Blob store      |

### Quality gates

Run all four before committing:

| Script               | What it does                                              |
| -------------------- | --------------------------------------------------------- |
| `pnpm run typecheck` | `next typegen` then `tsc --noEmit`                        |
| `pnpm run test:run`  | Full unit test suite, once                                |
| `pnpm run lint`      | oxlint with `--fix`, zero warnings tolerated              |
| `pnpm run format`    | Prettier write (`format:check` to verify without writing) |

```bash
pnpm run typecheck && pnpm run test:run && pnpm run lint && pnpm run format
```

Run them as separate commands, not piped — piping hides a non-zero exit from an earlier stage.

### Testing

| Script                         | What it does                                                                                                   |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `pnpm run test`                | Watch mode, dot reporter, quiet                                                                                |
| `pnpm run test:run`            | Single run                                                                                                     |
| `pnpm run test:coverage:check` | Coverage plus the regression gate in `scripts/check-coverage-regression.ts`                                    |
| `pnpm e2e`                     | Playwright against `pnpm start`: axe and the fold on every sitemap route, keyboard nav, audit, quote, invoices |

The e2e run sets any `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` so the thank-you shows the pay button; it never presses it, so
no Stripe key has to be real. `e2e/stripe.spec.ts` visits every sitemap route and fails if one asks a Stripe host for
anything or sets a cookie: Stripe.js belongs to the payment form alone.

It also sets a placeholder `NEXT_PUBLIC_GA_MEASUREMENT_ID` (CI uses `G-E2E0000000`), for the build and for the run, so
the consent banner is in the build. Every spec starts as a visitor who answered "No thanks" (`storageState` in
`e2e/playwright.config.ts`), which keeps the banner off the pages under test. `e2e/analytics-consent.spec.ts` starts
without an answer and checks the banner, the tag, the key events and the withdrawal; it answers Google's hosts
itself, so nothing leaves the machine.

`e2e/audits-full.spec.ts` sets the audit capacity to zero over the admin API, which closes the audit form for the
whole site, and puts the limit back when it is done. The suite runs its files in parallel, so that spec has a
Playwright project of its own, `audits-full`, which starts only after the main one has finished
(`scripts/e2e-config.spec.ts` pins it). To run it alone: `pnpm e2e --project audits-full --no-deps`. That run meets a
server with an empty rate limit, so it is no substitute for the whole suite: every form shares one limit per address,
which is why each test in that spec submits from an address of its own.

`e2e/invoice.spec.ts` drives the admin's own screens: it signs a browser in with the run's token as Payload's cookie,
sends an invoice and an estimate from the actions panel, and reads each at its token as a visitor. The invoice and
estimate pages are in no sitemap, so that spec runs axe on them itself. It never presses Pay, and the run has no Resend
key in CI, so the panel there says the email failed; the spec takes either answer, since the document is sent both
ways. It saves several drafts at once, which is what holds the number runs to one number a draft.

The eyebrow check (`e2e/eyebrow-contrast.spec.ts`) measures the hero's orange eyebrow on every sitemap route, on a phone
and on a laptop: its colour against the lightest pixel painted behind it. axe cannot do this, because the band's glow
and spotlight are a gradient and pseudo-elements, which it reports as incomplete instead of failing.

The fold check (`e2e/fold.spec.ts`) opens every sitemap route but the home page on a laptop (1280 × 720) and on a tablet
held upright (768 × 1024, above its sticky bar) and fails when the first content after the band that holds the h1 starts
below the fold. To run one e2e file, name it with `-g "<test title>"`:
a bare file filter is matched against the whole path, the worktree's directory name included.

`pnpm e2e` runs against a production build (`pnpm run build` first) with MongoDB up and seeded. The e2e
run also needs `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` for an admin login; on an empty database it registers that
user. CI (`.github/workflows/ci.yml`) runs two jobs side by side: the gates (type check, lint, format, unit tests
with coverage) in one, and a MongoDB service, the seed, the build and e2e in the other. A third, `All CI jobs passed`, waits for both and passes only when both did; it is the check `main` requires. The build starts from the webpack cache of the last build on `main`.

**Performance budgets** (mobile preset), on `/`, `/services`, `/work/north-carolina-pro-services` and
`/web-design/wake-forest`: performance 1 (the owner's bar since 2026-11-28, and the score PageSpeed Insights should
show; it was 0.95 or more before), largest contentful paint ≤ 2000 ms, cumulative layout shift 0. Nothing
enforces them automatically: Lighthouse is not part of CI, so check them by hand before merging a change that could
affect them:

1. With MongoDB up and seeded, run `pnpm run build`, then `pnpm start`.
2. Open each of the four routes in a Chrome incognito window, so extensions do not skew the score.
3. In DevTools, open the **Lighthouse** panel and choose **Navigation** mode, **Mobile** device and the **Performance**
   category, then **Analyze page load**.
4. Compare the performance score, LCP and CLS with the budgets above. Accessibility and best practices should also be
   1, and so should SEO after launch.

A local run says whether a change helps, never what PageSpeed Insights will print: its phone run draws a page at
once only when the document alone can be painted, and a second or two later otherwise, which a local run does not
show. The styles are therefore written into each page (`inlineCss` in `next.config.ts`), and `e2e/first-paint.spec.ts`
holds every route to it. After a deployment, read the phone run on PageSpeed Insights itself.

Coverage thresholds are 95% for statements, branches, functions, and lines, with a 2% regression tolerance. See
[`COVERAGE_METRICS.md`](COVERAGE_METRICS.md) for the full policy.

## Backups

Four scripts in `scripts/backup/` copy the two things the site cannot regenerate: the database and the media files.
Each takes `--env <path>` (default `.env`). The two database scripts act on whatever database that file names, so the
same command backs up local Docker or production depending only on the env file. The two media scripts act on the
production Blob store and no other: the env file gives them `BLOB_PROD_READ_WRITE_TOKEN` and `BLOB_PROD_STORE_ID`, the
token must belong to the store the id names (a leading `store_` on the id is accepted), and `VERCEL_ENV` and the
development and preview tokens are ignored. Without both variables, or with a token from another store, they stop
before anything is listed or uploaded. Archives go under `BACKUP_DIR` (default
`~/projects/braveneworg/backups/`, outside every checkout and worktree), and nothing is ever deleted: prune by hand.

| Script                                        | What it does                                                                                                                                                                                        |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm backup:db [--env <file>]`               | `mongodump --archive --gzip` of the database `DATABASE_URL` names, to `db/<database>-<UTC instant>.archive.gz`, then reads the gzip back to prove it is whole                                       |
| `pnpm restore:db [--env <file>] <archive>`    | `mongorestore --drop` into `DATABASE_URL`. A host that is not loopback is refused without `--allow-remote`                                                                                          |
| `pnpm backup:media [--env <file>]`            | Lists the production Blob store under `media/`, downloads every file by its public URL into `media/media-production-<instant>.tar.gz` with a `manifest.json` (pathname, size, upload time, SHA-256) |
| `pnpm restore:media [--env <file>] <archive>` | Verifies every file against the manifest, then uploads what the production store lacks at the same pathnames. `--overwrite` replaces existing files and also needs `--allow-production`             |

Requirements: `mongodump` and `mongorestore` (`brew install mongodb-database-tools`) and `tar`. The connection string
reaches the Mongo tools through a temporary owner-only config file, never a command-line argument, and the logs name
only the host and database.

**Production.** `vercel env pull --environment=production .env.production.local` writes the production variables into
a gitignored file (the Blob token is marked Sensitive in Vercel and will not come through; the owner has it elsewhere
and adds it to that file by hand, along with `BLOB_PROD_STORE_ID` if the pull left it out). Then:

```bash
pnpm backup:db --env .env.production.local
pnpm backup:media --env .env.production.local
```

Running `backup:db` against Atlas needs this machine's IP in the cluster's network access list. With the two Blob
variables in `.env` instead, a plain `pnpm backup:media` does the same: the site reads the production token only when
`VERCEL_ENV` is `production`, so `next dev` ignores it.

**Rehearse the restore.** A backup nobody has restored is a hope. With the Docker MongoDB up:

```bash
pnpm backup:db                 # from .env, the local database
pnpm restore:db ~/projects/braveneworg/backups/db/<archive>
```

The database restore drops each collection the archive holds and writes it again as the archive has it, indexes
included. A collection the archive does not hold is left as it is: `mongorestore --drop` drops only what it restores.
So an archive taken before the site gained a collection (waitlist entries, quote requests, invoices, estimates and
their number counter are the newest) puts the older content back and leaves those as they are today. To end with
exactly what an archive holds, restore it into an empty database.

The media restore always goes into the production store, so there is no other store to rehearse it against. It skips
files the store already has, so an ordinary restore only adds what is missing, which is nothing while the store is
whole; `--overwrite --allow-production` replaces files the live site is serving, and the Blob CDN caches each path for
a year, so expect stale images until the cache turns over.

**What this is not.** A media backup from a run with any failed download is kept with `-incomplete` in its name and
`"complete": false` in its manifest, exits non-zero, and does not count as a backup. The two backups belong together:
the documents name the files and the files mean nothing without the documents. Both land on the same laptop as the
repo, which is not protection against losing the laptop: copy the folder somewhere else as well. Without the
production token and store id in the env file (CI, a fresh clone) there is no store to reach, and both media scripts
say so; the development and preview stores and media on local disk are not covered.

## Project structure

```
src/
├── app/
│   ├── (frontend)/         # Public site: layout, pages, sitemap, OG images, preview and Stripe webhook routes
│   ├── (payload)/          # Payload admin + REST/GraphQL routes (generated)
│   ├── robots.ts
│   └── globals.css         # Tailwind entry + Blueprint design tokens
├── blocks/                 # Payload block configs, one folder per block
├── collections/            # Payload collections
├── globals/                # Payload globals
├── components/
│   ├── ui/                 # Design-system primitives
│   ├── blocks/             # One React component and one example per block
│   └── layout/, forms/, …  # Header, footer, audit, quote and contact forms, SEO, styleguide
├── emails/                 # React Email templates
├── lib/
│   ├── actions/            # Server Actions
│   ├── repositories/       # Cached, tagged Payload reads
│   ├── services/           # Turnstile, rate limiter, email, Stripe, audit payment
│   └── validation/         # Zod schemas
├── seed/                   # Seed data from the business plan
├── proxy.ts                # Nonce CSP and security headers
├── payload.config.ts       # Payload config (`@payload-config`)
└── payload-types.ts        # Generated by `pnpm run generate:types`
e2e/                        # Playwright specs and config
scripts/                    # Repo tooling and the seed script
docs/adr/                   # Architecture decision records
docs/lessons/               # Repo-specific lessons, grouped by category
```

`/styleguide` (development only; a 404 in production) shows the colours, type scale, spacing, every primitive and every
block with its example. The look is the "3 · Blueprint" direction of the owner's design canvas, described with its
boards and the few deliberate departures in [`docs/design/blueprint-boards.md`](docs/design/blueprint-boards.md): navy
ink on white, an accent blue for what can be pressed, an orange for the audit button and the marks, Manrope for headings
and IBM Plex Sans for text, drawn at 390, 834 and 1280. The phone
and desktop layouts switch at `md`; the sticky Call / Get-audit bar stays below `lg`.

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

Full contributor and AI-agent guidelines live in [`AGENTS.md`](AGENTS.md), with per-directory guides listed in its
"Directory guides" table. No guide may pass 200 lines (`scripts/agents-md.spec.ts`).

## Why oxlint and not ESLint?

`typescript-eslint` hard-throws on TypeScript 7, which makes the entire ESLint stack incompatible with this project's
compiler. oxlint parses TypeScript natively in Rust and has no `typescript` peer dependency.

Three ESLint plugins are still used — `eslint-plugin-security`, `eslint-plugin-better-tailwindcss`, and
`eslint-plugin-simple-import-sort` — loaded through oxlint's `jsPlugins` bridge. **That bridge is alpha and not covered
by semver.** This is a deliberate, accepted trade-off. If an oxlint upgrade makes those rules silently disappear, that
is the cause: pin oxlint rather than deleting the rules.

See [`docs/lessons/tooling/typescript-7-has-no-js-compiler-api.md`](docs/lessons/tooling/typescript-7-has-no-js-compiler-api.md) for the full background.

## License

The code is under the [Mozilla Public License 2.0](LICENSE). The site's content is not: its copy, images, name and logo
are all rights reserved, and [`NOTICE.md`](NOTICE.md) lists them, with the photographs and font that keep their own
licences.

Every file that can hold a comment opens with its notice: the MPL's on code, a copyright notice on the copy in
`src/seed/`. `scripts/license-header.spec.ts` fails on a file without the right one; run `pnpm license:headers` to write
it. JSON, images, fonts, plain text and the files a tool writes (the lockfile, Payload's generated files) carry none.

MPL-2.0 © Brave New Org, LLC
