<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# A Vitest fixture tripped two lint rules written for other things

**Date:** 2026-11-19
**Category:** testing

## What happened

The hook specs were made to run their tests at the same time, which needs a
repository per test instead of a shared `let`. Vitest's way to give a test
something of its own is a fixture, and its documentation writes one like
this:

```ts
export const hookTest = test.extend<{ fixture: Fixture }>({
  fixture: async ({}, use) => {
    const fixture = createFixture();
    await use(fixture);
    cleanupFixture(fixture);
  },
});
```

Both halves of that signature fail `pnpm run lint` here:

```
error react-hooks(rules-of-hooks): React Hook "use" is called in function
"Anonymous" that is neither a React function component nor a custom React
Hook function.

error eslint(no-empty-pattern): Empty object binding pattern
```

Vitest's own docs carry an `eslint-disable` comment on that line, and this
repository takes no suppression comments.

## Why

Vitest reads the first parameter's destructuring pattern to learn which
other fixtures a fixture depends on, so the parameter has to be a pattern
even when it names nothing. The second parameter is conventionally called
`use`, which is also the name of a React hook, and `rules-of-hooks` goes by
the name alone.

## The rule

- Name the second parameter `provide`, not `use`.
- Take something real from the first: `onTestFinished` is in every test's
  context, and registering the cleanup with it replaces the code that would
  have followed `await use(…)`.

  ```ts
  fixture: async ({ onTestFinished }, provide) => {
    const fixture = createFixture();

    onTestFinished(() => cleanupFixture(fixture));
    await provide(fixture);
  },
  ```

- In a concurrent test take `expect` from the test's own argument
  (`async ({ fixture, expect }) => …`), and write a parameterised one with
  `.for`, which hands the context over as a second argument; `.each` does
  not.
- `hookTest` in `scripts/husky-test-utils.ts` is the pattern to copy.

## Generalisation

A lint rule that goes by a name or a shape will meet code from another
library that has the same name or shape for its own reasons. The answer here
is a spelling that satisfies both, never a comment that switches the rule
off.
