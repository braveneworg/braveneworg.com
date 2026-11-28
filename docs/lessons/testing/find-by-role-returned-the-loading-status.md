<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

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

## The state in between (2026-11-22)

`invoice-checkout.spec.tsx` asserted the other half of the same race: what
is shown _while_ the answer is awaited ("Confirming your payment…"). The
mocked action answered on a later tick, as the rule above asks, and the test
then looked for the in-between state after an `await act(…)`. Whether the
tick had fired by then varied: the pre-commit run failed once and passed on
the retry, three full runs passed, and the hook's own command failed two
runs in six.

- A test of the state in between hands the component an answer that never
  comes: `mockReturnValue(new Promise(() => undefined))`. A later tick is
  for tests of what replaces that state.
- When a hook's test run fails and the retry passes, do not go on. Run the
  hook's own command (`pnpm exec vitest run --changed HEAD~1`) until it
  fails again and read the name. A full `test:run` schedules the files
  differently and may never show it.
- Do not pipe a commit's output through `tail`: the failing test's name is
  the first thing a short tail cuts off.
