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

/** The lines of the `ci.yml` step called `name`, from its `- name:` line to the next step. */
const ciStep = (name: string): string[] => {
  const lines = readFileSync(path.join(WORKFLOWS, 'ci.yml'), 'utf8').split('\n');
  const start = lines.findIndex((line) => line.trim() === `- name: ${name}`);
  if (start === -1) {
    return [];
  }
  const indent = lines.at(start)?.indexOf('-') ?? 0;
  const end = lines.findIndex((line, index) => index > start && line.trim() !== '' && line.search(/\S/) <= indent);
  return lines.slice(start, end === -1 ? undefined : end).map((line) => line.trim());
};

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

  // GitHub's runner scores the same pages lower than a Mac; `lighthouserc.cjs`
  // holds performance to 0.95 unless this is set.
  it('hold Lighthouse performance to 0.90 in CI', () => {
    expect(ciStep('Lighthouse CI')).toContain('LHCI_MIN_PERFORMANCE: "0.90"');
  });

  // `upload-artifact` v4 skips hidden files by default, and `.lighthouseci/`
  // is one: the step reported success while uploading nothing. The paths stay
  // explicit so no other hidden file, such as a `.env`, is swept in.
  describe('the Keep reports step', () => {
    it('uploads hidden directories', () => {
      expect(ciStep('Keep reports')).toContain('include-hidden-files: true');
    });

    it('uploads only the three report directories', () => {
      const step = ciStep('Keep reports');
      const first = step.indexOf('path: |') + 1;
      // The block ends at the next `key:` line; no path contains a colon.
      const end = step.findIndex((line, index) => index >= first && line.includes(':'));

      expect(step.slice(first, end)).toEqual(['playwright-report/', 'e2e/test-results/', '.lighthouseci/']);
    });
  });
});
