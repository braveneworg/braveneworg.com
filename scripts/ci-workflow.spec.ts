/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { spawnSync } from 'node:child_process';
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

/** The lines of the `ci.yml` job keyed `id` as written, from its `id:` line to the next job. */
const jobSource = (id: string): string[] => {
  const lines = ciSource().split('\n');
  const start = lines.indexOf(`  ${id}:`);
  if (start === -1) {
    return [];
  }
  const end = lines.findIndex((line, index) => index > start && /^ {2}\S/.test(line));
  return lines.slice(start, end === -1 ? undefined : end);
};

/** The trimmed lines of the `ci.yml` job keyed `id`, from its `id:` line to the next job. */
const jobLines = (id: string): string[] => jobSource(id).map((line) => line.trim());

/** The job's own settings, trimmed: the lines one level inside `id:`, and none from its steps. */
const jobSettings = (id: string): string[] =>
  jobSource(id)
    .filter((line) => /^ {4}\S/.test(line))
    .map((line) => line.trim());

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
      /^ {2}verify:\n {4}name: All CI jobs passed$/m
    );
  });

  // The gates and the build with its end-to-end run need nothing from each
  // other, so they run as two jobs side by side: in one job the gates stood in
  // front of the build for two minutes. The ruleset knows one check, and
  // `verify` is it: a job that waits for both and passes only when both did.
  describe('the required check', () => {
    /**
     * The exit status of the step's script for a pair of job results, run as
     * the runner runs a `run:` block. -1 when there is no script to run.
     */
    const verdict = (gates: string, e2e: string): number => {
      const step = ciStep('Require both jobs');
      const first = step.indexOf('run: |') + 1;

      if (first === 0) {
        return -1;
      }

      const script = step.slice(first).join('\n');
      const { status } = spawnSync('bash', ['--noprofile', '--norc', '-e', '-o', 'pipefail', '-c', script], {
        env: { ...process.env, E2E: e2e, GATES: gates },
      });

      return status ?? -1;
    };

    it('waits for the gates and for e2e', () => {
      expect(jobSettings('verify')).toContain('needs: [gates, e2e]');
    });

    // A job whose `needs` failed is skipped unless it says otherwise, and
    // GitHub counts a skipped required check as passed: the pull request would
    // be mergeable with a red gate.
    it('runs whatever became of the jobs it waits for', () => {
      expect(jobSettings('verify')).toContain('if: always()');
    });

    it('is handed the result of each job', () => {
      const step = ciStep('Require both jobs');

      expect(step).toContain('GATES: ${{ needs.gates.result }}');
      expect(step).toContain('E2E: ${{ needs.e2e.result }}');
    });

    it('passes when both jobs passed', () => {
      expect(verdict('success', 'success')).toBe(0);
    });

    // Anything but two successes: a failure, a cancelled run, a job that was
    // skipped, and a result that never arrived.
    it.each([
      ['failure', 'success'],
      ['success', 'failure'],
      ['cancelled', 'success'],
      ['success', 'cancelled'],
      ['skipped', 'success'],
      ['success', 'skipped'],
      ['', 'success'],
      ['success', ''],
    ])('fails when the gates came back "%s" and e2e "%s"', (gates, e2e) => {
      expect(verdict(gates, e2e)).toBe(1);
    });
  });

  describe('the gates job', () => {
    // The same four the pre-push hook runs, so a push that passed locally is
    // held to nothing new here.
    it('runs the type check, the linter, the format check and the unit tests with coverage', () => {
      const lines = jobLines('gates');
      const gates = [
        'run: pnpm run typecheck',
        'run: pnpm exec oxlint --max-warnings 0',
        'run: pnpm run format:check',
        'run: pnpm run test:coverage:check',
      ];

      expect(gates.filter((gate) => !lines.includes(gate))).toEqual([]);
    });

    // A job-level `env:` reaches every step. While the unit tests shared a job
    // with the build, a placeholder added for the build switched a feature on
    // under eight of them. The build's variables now stay with the build.
    it('gives the unit tests none of the environment of the site under test', () => {
      const settings = jobSettings('gates');

      expect({
        found: settings.includes('runs-on: ubuntu-latest'),
        env: settings.filter((line) => line.startsWith('env:')),
      }).toEqual({
        found: true,
        env: [],
      });
    });
  });

  describe('the e2e job', () => {
    // The consent banner and the Google tag exist only in a build that has a
    // measurement ID. Without one here, `e2e/analytics-consent.spec.ts` would
    // have nothing to test and the banner would reach production unchecked.
    it('builds the site under test with a placeholder Google Analytics measurement ID', () => {
      expect(jobLines('e2e')).toContain('NEXT_PUBLIC_GA_MEASUREMENT_ID: G-E2E0000000');
    });

    it('seeds, builds and tests in that order', () => {
      const lines = jobLines('e2e');
      const order = ['- name: Seed', '- name: Build', '- name: End-to-end'].map((step) => lines.indexOf(step));

      expect({ found: order.every((index) => index !== -1), inOrder: order.toSorted((a, b) => a - b) }).toEqual({
        found: true,
        inOrder: order,
      });
    });

    // `--with-deps` runs apt against the Ubuntu archive before every download.
    // On a good day that is fourteen seconds spent installing nine fallback
    // font packages (the runner image already has every library Chromium
    // loads); on a bad one the step took 255 seconds, and on 2026-11-11 the
    // archive did not resolve at all and every run failed there. `--only-shell`
    // leaves out the headed browser, which a headless run never starts.
    it('installs the headless browser alone, without apt', () => {
      expect(ciStep('Install Playwright browser')).toContain('run: pnpm exec playwright install --only-shell chromium');
    });
  });

  // Webpack's cache of the last build on `main`, so a build compiles what
  // changed and not the whole site. Only `.next/cache/webpack`: the rest of
  // `.next/cache` holds fetched data and optimised images, which belong to
  // one build's database.
  describe('the webpack cache', () => {
    const KEY = "webpack-${{ hashFiles('pnpm-lock.yaml', 'next.config.ts', '.github/workflows/ci.yml') }}-";

    it('holds the webpack cache directory and nothing else', () => {
      expect({
        restored: ciStep('Restore the webpack cache').filter((line) => line.startsWith('path:')),
        saved: ciStep('Save the webpack cache').filter((line) => line.startsWith('path:')),
      }).toEqual({ restored: ['path: .next/cache/webpack'], saved: ['path: .next/cache/webpack'] });
    });

    // A cache is only as correct as its key. The dependencies, the build's
    // config and the variables it is given (the `env:` of this workflow) all
    // reach the output without being a source file webpack hashes, so a
    // change to any of them starts from nothing. With all three unchanged, a
    // build starts from the newest one that had them.
    it('is keyed on the lockfile, the Next config, this workflow and the commit', () => {
      expect({
        restoreKey: ciStep('Restore the webpack cache').includes(`key: ${KEY}\${{ github.sha }}`),
        fallback: ciStep('Restore the webpack cache').includes(`restore-keys: ${KEY}`),
        saveKey: ciStep('Save the webpack cache').includes(`key: ${KEY}\${{ github.sha }}`),
      }).toEqual({ restoreKey: true, fallback: true, saveKey: true });
    });

    // A pull request reads the cache `main` saved and saves none of its own:
    // every build would otherwise add its copy to the repository's allowance.
    it('is saved by a push to main only', () => {
      expect(ciStep('Save the webpack cache')).toContain("if: github.event_name == 'push'");
    });

    // Next puts the key that encrypts a server action's closure into the
    // version of webpack's cache, and makes a new key for every build unless
    // it finds the last one in `.next/cache/.rscinfo`, which is not restored.
    // Without a fixed key each build's cache had a version of its own: it was
    // restored in four seconds and the compile was no shorter (60 s, run
    // 44526557026, second attempt). The key is a placeholder, all zero bytes:
    // it protects nothing but the throwaway server e2e runs against.
    it('gives every build the same server action key, of a length AES takes', () => {
      const PREFIX = 'NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: ';
      const [key = ''] = jobLines('e2e')
        .filter((line) => line.startsWith(PREFIX))
        .map((line) => line.slice(PREFIX.length));

      expect({ key, bytes: Buffer.from(key, 'base64').length }).toEqual({ key: `${'A'.repeat(43)}=`, bytes: 32 });
    });

    // The cache makes a build faster and nothing else. A cache service that
    // is down must cost time, never a red check or a deploy that did not run.
    it('cannot fail the job', () => {
      expect({
        restore: ciStep('Restore the webpack cache').includes('continue-on-error: true'),
        save: ciStep('Save the webpack cache').includes('continue-on-error: true'),
      }).toEqual({ restore: true, save: true });
    });

    it('is restored before the build and saved after it', () => {
      const lines = jobLines('e2e');
      const order = ['- name: Restore the webpack cache', '- name: Build', '- name: Save the webpack cache'].map(
        (step) => lines.indexOf(step)
      );

      expect({ found: order.every((index) => index !== -1), inOrder: order.toSorted((a, b) => a - b) }).toEqual({
        found: true,
        inOrder: order,
      });
    });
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
