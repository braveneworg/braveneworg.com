# Sentry setup

Sentry reports the site's errors to the owner. It is off until
`NEXT_PUBLIC_SENTRY_DSN` holds a DSN: without one the server never starts the
SDK, the browser never fetches it, and the CSP names no Sentry host.

The site is built for Sentry's free **Developer** plan
([pricing](https://sentry.io/pricing/), read 2026-11-26): 5k errors and 50
replays a month, a 30-day lookback and one user. Sentry's docs say that data
sent past a quota is dropped, not billed
([pricing docs](https://docs.sentry.io/pricing/)). To stay inside it the site
sends:

- **errors only.** No traces, logs, metrics or release-health sessions leave
  the site, though the plan includes some of each.
- **a replay only of a session that met an error** (`replaysOnErrorSampleRate: 1`,
  `replaysSessionSampleRate: 0`), never of a session that went well.
- **no error twice.** A server error reaches the browser with its message
  replaced and a `digest`; the server already reported it, so the browser does
  not.
- **nothing from other sites' scripts or from browser extensions**
  (`allowUrls`).

## What is reported

| Where   | What                                                                                      | How                                                          |
| ------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Server  | An error thrown while rendering, in a route handler, a Server Action or the proxy         | `onRequestError` in `src/instrumentation.ts`                 |
| Server  | An error the site catches and logs with `payload.logger.error` (forms, Stripe, invoicing) | the pino integration (`src/lib/server-sentry.ts`)            |
| Browser | An uncaught error or rejected promise, on the site and in the admin                       | `src/instrumentation-client.ts`, `src/lib/browser-sentry.ts` |
| Browser | An error an error boundary caught (`error.tsx`, `global-error.tsx`)                       | `browserSentry.report`                                       |

The browser SDK is a chunk of its own. It is fetched once the page has loaded
and the browser is idle, so it adds nothing to a visitor's first paint. An
error before that starts it at once and is reported.

## What a report never holds

`DATA_COLLECTION` and `scrubEvent` (`src/lib/sentry.ts`) keep out the user,
cookies, every header but the user agent, request bodies (what a visitor typed
into a form), query strings (a Checkout Session id), local variables in a stack
frame, and the token in the address of an invoice, an estimate or an audit's
pay page. A replay masks every word, field and image, starts on no token page,
and records every link to one as a blank box: its first snapshot keeps an
element's `href` as it is. The privacy policy (`src/seed/legal.ts`) says all of this; change
both together.

## What you do in Sentry

1. Create an account on the Developer plan, then a project for the **Next.js**
   platform. Copy its **DSN**. It is public: it lets a browser send events and
   nothing else.
2. In the project's settings, open
   [**Security & Privacy**](https://sentry.io/orgredirect/organizations/:orgslug/settings/projects/:projectId/security-and-privacy/)
   and turn on **Prevent Storing of IP Addresses**. The privacy policy promises
   it: a browser sends its report to Sentry directly, so Sentry sees the
   visitor's address.
3. Create an
   [**Organization Token**](https://sentry.io/orgredirect/organizations/:orgslug/settings/auth-tokens/)
   for uploading source maps. It is a secret.
4. Check **Settings > Spike Protection** for the project. Sentry's docs say it
   drops events during a spike and is set per project
   ([spike protection](https://docs.sentry.io/pricing/quotas/spike-protection/));
   they do not say whether a new organization has it on, so look.

## What you do in Vercel

Add to the project's **Production** environment, then deploy:

| Variable                 | Value                                     |
| ------------------------ | ----------------------------------------- |
| `NEXT_PUBLIC_SENTRY_DSN` | the DSN from step 1                       |
| `SENTRY_ORG`             | the organization's slug                   |
| `SENTRY_PROJECT`         | the project's slug                        |
| `SENTRY_AUTH_TOKEN`      | the token from step 3 (mark it sensitive) |

`NEXT_PUBLIC_SENTRY_DSN` is written into the browser bundle at build time, so
a change needs a new deployment. The deploy job in CI runs `vercel deploy`,
which builds on Vercel with these variables; the CI build has none of them,
uploads nothing and reports nothing. Without the token the build still
succeeds, and browser stack traces stay minified. A failed upload warns and the
build goes on. Browser source maps are deleted from the build after the upload,
so none is ever served.

Leave the DSN off Preview, or give Preview a project of its own: the free
plan's quota is shared by every environment that reports to the project.

## Check it once live

Open the site with the browser's developer tools on the Network tab: after
the page settles, a request for the Sentry chunk and none to the ingest host.
Then throw an error from the console of a page
(`setTimeout(() => { throw new Error('Sentry check') })`). Sentry should list
it under **Issues** within a minute. Resolve it afterwards.
