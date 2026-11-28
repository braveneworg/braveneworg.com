<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# src/collections/ — Payload CMS

Read with [`src/AGENTS.md`](../AGENTS.md). Load `docs/lessons/payload/`
before Payload config, auth, admin or upload work. These rules cover the
Payload config as a whole: `src/payload.config.ts`, `src/collections/`,
`src/globals/`, `src/blocks/` and the admin scaffold in `src/app/(payload)/`.

## Setup

- Payload CMS 3.94 (`payload` + `@payloadcms/*`, all pinned to the same
  exact version) installed into this Next app — admin at `/admin`, REST and
  GraphQL under `/api`, config in `src/payload.config.ts` (imported as
  `@payload-config`), MongoDB through `@payloadcms/db-mongodb`, Lexical rich
  text, Vercel Blob media storage (`@payloadcms/storage-vercel-blob`; uploads
  stay in `media/` on disk without the environment's token, which
  `src/lib/blob-token.ts` picks by `VERCEL_ENV`),
  `@payloadcms/plugin-seo`, and `@payloadcms/ui` for the one component the
  site adds to the admin (`src/components/admin/`). Payload v4 is beta and not
  used; never run `create-payload-app`.
- One named export per file in `src/collections/`, `src/globals/` and
  `src/blocks/<name>/config.ts`. Shared field factories (`slug`, `link`,
  `seo`) and access functions live in `src/lib/fields/` and
  `src/lib/access/`.
- Server actions write with the Local API and `overrideAccess: true` only for
  collections closed to the public (`audit-requests`). How server code logs
  is in `src/lib/AGENTS.md`, "Logging".

## Generated files

- Generated files are never edited or annotated: `src/payload-types.ts`
  (`pnpm run generate:types` after any collection or block change),
  `src/app/(payload)/**` and `importMap.js` (`pnpm run generate:importmap`).
  Lint, Prettier and coverage ignore them, and they never take suppression
  comments. The exceptions are four
  hand-written lines in the admin scaffold: `export const instant = false`
  in `src/app/(payload)/layout.tsx`, without which every admin page raises
  "Blocking Route" in the dev overlay whatever the validation level, and
  `await connection()` before the render in that layout and in the admin
  segment's `page.tsx` and `not-found.tsx`, so Cache Components never
  prerenders the admin and meets Payload's `Date.now()` and `new Date()`.
  `src/app/payload-admin.spec.ts` pins all four; re-add them after any
  regeneration.
  See `docs/lessons/react-nextjs/blocking-route-check-ignores-the-validation-level.md`.
- After changing a custom admin component's path, run
  `pnpm run generate:importmap`. The admin has no Tailwind; a component there
  is styled with a CSS module on the admin's custom properties.

## Headers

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

## Email and login

- Payload's own email (the password reset, `payload.sendEmail`) goes through
  `@payloadcms/email-resend`, built by `payloadEmail` in
  `src/lib/payload-email.ts`: `RESEND_API_KEY`, sender `admin@braveneworg.com`,
  off without a key. Reset emails are one per user per hour
  (`Users.auth.forgotPassword`). The lead emails stay in `EmailService` with
  their own sender, `EMAIL_FROM`.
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
