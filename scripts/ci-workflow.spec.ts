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

const ciSource = (): string => readFileSync(path.join(WORKFLOWS, 'ci.yml'), 'utf8');

/** The trimmed lines of the `ci.yml` job keyed `id`, from its `id:` line to the next job. */
const jobLines = (id: string): string[] => {
  const lines = ciSource().split('\n');
  const start = lines.indexOf(`  ${id}:`);
  if (start === -1) {
    return [];
  }
  const end = lines.findIndex((line, index) => index > start && /^ {2}\S/.test(line));
  return lines.slice(start, end === -1 ? undefined : end).map((line) => line.trim());
};

/** The lines of the `ci.yml` step called `name`, from its `- name:` line to the next step. */
const ciStep = (name: string): string[] => {
  const lines = ciSource().split('\n');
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

  // `main`'s ruleset requires this check by name; renaming the job without
  // updating the ruleset leaves every pull request waiting on a check that
  // never reports.
  it('name the CI job as the ruleset requires it', () => {
    expect(readFileSync(path.join(WORKFLOWS, 'ci.yml'), 'utf8')).toMatch(
      /^ {2}verify:\n {4}name: Gates, build and e2e$/m
    );
  });

  // The consent banner and the Google tag exist only in a build that has a
  // measurement ID. Without one here, `e2e/analytics-consent.spec.ts` would
  // have nothing to test and the banner would reach production unchecked.
  it('build the site under test with a placeholder Google Analytics measurement ID', () => {
    expect(jobLines('verify')).toContain('NEXT_PUBLIC_GA_MEASUREMENT_ID: G-E2E0000000');
  });

  it('run no Lighthouse step', () => {
    expect(ciStep('Lighthouse CI')).toEqual([]);
  });

  // The gates run on every pull request and again on the merge commit on
  // `main`; the deploy job below hangs off that second run.
  it('run on pull requests and on pushes to main only', () => {
    expect(ciSource()).toMatch(/^on:\n {2}push:\n {4}branches: \[main\]\n {2}pull_request:\n/m);
  });

  // Vercel's Git integration is off (`vercel.json`), so this job is the only
  // way production gets deployed, and it runs only after every gate passed on
  // `main` itself.
  describe('the deploy job', () => {
    it('exists, named for the dashboard, and waits for the gates', () => {
      expect(ciSource()).toMatch(/^ {2}deploy:\n {4}name: Deploy to Vercel production\n {4}needs: verify\n/m);
    });

    it('runs only for a push to main', () => {
      expect(jobLines('deploy')).toContain("if: github.event_name == 'push' && github.ref == 'refs/heads/main'");
    });

    // One deploy at a time, in push order, and never cancel one mid-flight.
    it('serialises production deploys', () => {
      const lines = jobLines('deploy');

      expect(lines).toContain('group: vercel-production');
      expect(lines).toContain('cancel-in-progress: false');
    });

    // A version is immutable once on npm; a bare `vercel` would run whatever
    // is latest at deploy time. Same reasoning as SHA-pinned actions.
    it('pins the Vercel CLI to an exact version', () => {
      const [run = ''] = ciStep('Deploy').filter((line) => line.includes('vercel@'));

      expect(run).toMatch(/pnpm dlx vercel@\d+\.\d+\.\d+ deploy /);
    });

    it('deploys to production without prompts', () => {
      const [run = ''] = ciStep('Deploy').filter((line) => line.includes('vercel@'));

      expect(run).toContain(' --prod');
      expect(run).toContain(' --yes');
    });

    // Vercel's CI guidance: the env var, never `--token`, which shows in
    // process lists and logs.
    it('authenticates through the environment', () => {
      const lines = jobLines('deploy');

      expect(lines).toContain('VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}');
      expect(lines).toContain('VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}');
      expect(lines).toContain('VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}');
      expect(lines.filter((line) => !line.startsWith('#')).some((line) => line.includes('--token'))).toBe(false);
    });
  });

  describe('the Keep reports step', () => {
    /** The step's `path: |` block, which ends at the next `key:` line; no path contains a colon. */
    const reportPaths = (): string[] => {
      const step = ciStep('Keep reports');
      const first = step.indexOf('path: |') + 1;
      const end = step.findIndex((line, index) => index >= first && line.includes(':'));
      return step.slice(first, end);
    };

    it('uploads only the Playwright report directories', () => {
      expect(reportPaths()).toEqual(['playwright-report/', 'e2e/test-results/']);
    });

    // `upload-artifact` v4 skips hidden files by default, so a dot directory
    // among the paths needs `include-hidden-files: true` or it uploads nothing
    // while the step stays green. Without one, the option would only widen
    // what the paths can sweep in.
    it('includes hidden files exactly when a path is hidden', () => {
      const hidden = reportPaths().some((reportPath) => reportPath.startsWith('.'));

      expect(ciStep('Keep reports').includes('include-hidden-files: true')).toBe(hidden);
    });
  });
});
