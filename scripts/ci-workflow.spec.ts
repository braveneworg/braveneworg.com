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

/** `image: name:tag@sha256:…` in a job's `services`. */
const IMAGE = /^\s*image: (\S+)/gm;
const DIGEST = /@sha256:[0-9a-f]{64}$/;

/** The first capture of `pattern` on every line it matches, across all workflows. */
const workflowValues = (pattern: RegExp): string[] =>
  readdirSync(WORKFLOWS)
    .filter((file) => file.endsWith('.yml'))
    .flatMap((file) =>
      [...readFileSync(path.join(WORKFLOWS, file), 'utf8').matchAll(pattern)].map(([, value = '']) => value)
    );

const workflowUses = (): string[] => workflowValues(USES);
const workflowImages = (): string[] => workflowValues(IMAGE);

describe('GitHub Actions workflows', () => {
  it('use at least one action', () => {
    expect(workflowUses()).not.toEqual([]);
  });

  it('pin every action to a commit SHA', () => {
    expect(workflowUses().filter((action) => !PINNED.test(action))).toEqual([]);
  });

  // Same reason for container images: a tag such as `mongo:8` moves to new
  // releases, and `mongo:8` moving to 8.3 broke the service on GitHub's runner
  // kernel.
  it('pin every service image to a digest', () => {
    expect(workflowImages().filter((image) => !DIGEST.test(image))).toEqual([]);
  });

  it('run the CI database on MongoDB 8.2.12', () => {
    expect(workflowImages()).toEqual([expect.stringMatching(/^mongo:8\.2\.12@sha256:/)]);
  });
});
