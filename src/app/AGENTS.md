# src/app/ and src/components/ — UI: components, forms, styling

Read with [`src/AGENTS.md`](../AGENTS.md). Load `docs/lessons/react-nextjs/`
before UI or bundling work.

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
