<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# src/app/ and src/components/ — UI: components, forms, styling

Read with [`src/AGENTS.md`](../AGENTS.md). The design system (the boards,
colour, links, blocks) is in [`src/components/AGENTS.md`](../components/AGENTS.md).
Load `docs/lessons/react-nextjs/` before UI or bundling work.

These rules cover both directories. Routes, layouts and pages live in
`src/app/`; every component lives in `src/components/`, outside the App Router
so that nothing under `app/` is anything but routing.

## Components

- Function components only — never class components. Keep them small; split
  large files. Destructure props with explicit types.
- State: React built-ins (`useState` / `useReducer` / `useContext`). Reach for
  an external store (Zustand, Redux) only when architectural complexity
  justifies it — not by default.
- React 19 concurrency where it improves UX: `useTransition` for non-urgent
  updates, `useDeferredValue` for expensive derived renders, `useId` for
  hydration-safe IDs.
- `globalThis`, not `window`, for client globals (SSR safety). Wrap risky
  subtrees in error boundaries; handle async failures gracefully. Never ship
  `console.log`. Never use `alert` / `prompt` — render the
  message inline (an `aria-live` region or a native `<dialog>`).

## Forms

- React Hook Form + Zod via `zodResolver`. Check
  `src/components/**/*` for an existing field before building one.
- A lead form (anything that posts to the lead gate) is built on `LeadForm`
  (`src/components/forms/lead-form.tsx`): pass a schema, an action, the
  fields and a thank-you. A dialog that holds another form goes in `beside`,
  never inside the form. Keep the shell's interface narrow: a need only one
  form has belongs in that form's fields or thank-you.

## Styling & accessibility

- Mobile-first; Tailwind v4 utilities only — no `@apply`, no inline styles.
  Compose conditional classes with `cn()`.
- Primitives live in `src/components/ui`; reuse before creating. There is no
  component library. Icons from `lucide-react`; Never use checkboxes in
  mobile-first UIs — use toggles or radio buttons.
- Semantic HTML, ARIA, and keyboard navigation are required.

## Performance

- Code-split and lazy-load non-critical UI (`React.lazy` + `Suspense`,
  `next/dynamic`) with skeleton/Suspense fallbacks — but in the App Router
  `next/dynamic` never SSRs the real component.
- Use `next/image` for images. Memoize (`memo` / `useCallback` / `useMemo`)
  only where profiling shows it helps — never by default. Content is cached
  on the server by the repositories; never add a client-side content cache.
- A page is painted from its document alone: the styles are written into it
  (`inlineCss`, `next.config.ts`), and the head holds the first paint for
  the page's last element (`WaitForPageEnd` and `PageEnd`,
  `src/components/layout/page-end.tsx`). `PageEnd` stays the last thing a
  root layout of the site writes, and no linked stylesheet goes between a
  visitor and that paint. `e2e/first-paint.spec.ts` holds every sitemap
  route to both. The fonts stay preloaded, which the same spec holds too:
  with the preload off (tried 2026-11-30) a phone's page moved when they
  swapped in, 0.136 on `/services` on PageSpeed Insights.
  See `docs/lessons/tooling/pagespeed-gives-a-phone-page-one-prompt-frame.md`.
  See `docs/lessons/tooling/a-preloaded-font-held-the-phones-first-frame.md`.
  See `docs/lessons/testing/a-layout-shift-read-on-a-mac-was-not-the-phones.md`.
- PageSpeed's phone score falls two to three points whenever Next's main
  script starts before the largest paint, so nothing of ours stands
  between the two: an above-the-fold upload is decoded with its frame
  (`MediaImage`, `priority`), a component reads no box as it mounts (it
  waits for a `ResizeObserver`'s first report, as `MainNav` does), and no
  module a client chunk can hold does costly work as it loads.
  See `docs/lessons/tooling/pagespeed-counts-scripts-run-before-the-largest-paint.md`.
  See `docs/lessons/react-nextjs/a-box-read-at-mount-laid-the-page-out-during-hydration.md`.

## Accessibility and performance budgets

- `pnpm e2e` runs axe (WCAG 2.2 AA) on every sitemap route and must report no
  violations. Every page keeps the header `tel:` link and, below `lg`, the
  sticky Call / Get-audit bar. CI runs it after the build, and a change that
  fails it, or any other CI gate, does not merge.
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
  CI, so the budgets are a manual check until the owner adds a replacement:
  mobile preset, on `/`, `/services`, `/work/north-carolina-pro-services`
  and `/web-design/wake-forest`, performance 1, LCP ≤ 2000 ms, CLS = 0. A
  score of 1 is the owner's bar since 2026-11-28 (0.95 before), and they
  read it on PageSpeed Insights. To check: `pnpm run build && pnpm start`,
  then Lighthouse in Chrome DevTools (Navigation mode, Mobile) on each
  route. README "Testing"
  has the steps. Lighthouse's SEO score should be 1 (indexing:
  `src/lib/AGENTS.md`, "Security headers").
