# `findByRole('status')` returned the loading status, not the answer

**Date:** 2026-11-08
**Category:** testing

## What happened

`audit-checkout.spec.tsx` rendered the checkout with the server action mocked
to answer "already paid" and asserted on the first status element:

```ts
expect((await screen.findByRole('status')).textContent).toEqual(expect.stringContaining('Paid.'));
```

The suite was green locally and in most CI runs. Under `--coverage` it
failed once with:

```
- "text": StringContaining "Paid.",
+ "text": "Loading the payment form…",
```

and passed on the rerun.

## Why

The component renders `<output>Loading the payment form…</output>` on its
first render, and `<output>` has the `status` role. `findByRole` is `waitFor`
around `getByRole`: it runs the query at once and returns the first match.
Whether the mocked action's `.then` has already swapped the loading status
for the paid one depends on how many microtasks ran before that first check,
and coverage instrumentation shifts the timing. The query was satisfied by
an element the test was not interested in.

## The rule

- When a loading state and the awaited state share a role, wait for the
  awaited state's own text (`findByText(/^Paid\./)`) and assert its role
  afterwards, never for the role alone.
- Mock a server action to answer on a later tick (`setTimeout(…, 0)`) in
  the specs that check what replaces the loading state. A `mockResolvedValue`
  can settle before the first `waitFor` check and hide the race; the later
  tick makes a role-only query fail every time, so the spec proves it waits.
- A spec that passes on a rerun is a spec with a race, not a spec that
  passed. Find what the query matched the first time.

## Generalisation

`findBy*` promises only that _some_ match exists, not that the match is the
one the test means. Query for what distinguishes the final state.
