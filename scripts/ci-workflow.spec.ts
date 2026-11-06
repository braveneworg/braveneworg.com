import { readdirSync, readFileSync } from 'node:fs';
import * as path from 'node:path';

/**
 * Every action a workflow runs is pinned to a full commit SHA. A tag such as
 * `@v4` can be moved to other code by whoever controls the action's
 * repository; a commit cannot, so CI runs exactly the code that was reviewed.
 */
const WORKFLOWS = path.join(import.meta.dirname, '..', '.github', 'workflows');

/** `uses: owner/repo@ref`, with or without the `- ` of a list item. */
const USES = /^\s*(?:- )?uses: (\S+)/gm;
const PINNED = /@[0-9a-f]{40}$/;

const workflowUses = (): string[] =>
  readdirSync(WORKFLOWS)
    .filter((file) => file.endsWith('.yml'))
    .flatMap((file) =>
      [...readFileSync(path.join(WORKFLOWS, file), 'utf8').matchAll(USES)].map(([, action = '']) => action)
    );

describe('GitHub Actions workflows', () => {
  it('use at least one action', () => {
    expect(workflowUses()).not.toEqual([]);
  });

  it('pin every action to a commit SHA', () => {
    expect(workflowUses().filter((action) => !PINNED.test(action))).toEqual([]);
  });
});
