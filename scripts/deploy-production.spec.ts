/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';

const SCRIPT = path.join(import.meta.dirname, '..', '.github', 'scripts', 'deploy-production.sh');
const HOST = 'site-abc123-team.vercel.app';
const LOOKUP = `api /v13/deployments/${HOST}?teamId=team_test`;

/** The parts of the API's answer the script reads. */
interface Deployment {
  readyState?: string;
  readySubstate?: string;
  readyStateReason?: string;
  aliasError?: { message: string };
}

/** What one look at the API brings: a deployment, text that is no JSON, or a failed call. */
type Look = Deployment | 'not JSON' | 'lookup fails';

interface DeployOptions {
  /** What `vercel deploy` prints. */
  output?: string;
  /** What `vercel deploy` exits with. */
  deployStatus?: number;
}

interface DeployRun {
  status: number | null;
  stdout: string;
  summary: string;
  /** The arguments of each call to `pnpm`. */
  calls: string[];
  /** The seconds of each `sleep`. */
  sleeps: string[];
}

const BUILDING: Look = { readyState: 'BUILDING' };
const LIVE: Look = { readyState: 'READY', readySubstate: 'PROMOTED' };
const BLOCKED: Look = { readyState: 'BLOCKED', readyStateReason: 'The commit author has no permission.' };
const BLOCKED_ERROR = '::error title=Vercel deployment BLOCKED::The commit author has no permission.';

/**
 * Stands in for `pnpm dlx vercel@…`. It writes down each call, prints the
 * URL for `deploy`, and answers each `api` call with the next look; the last
 * one repeats. The real answers for a blocked and a live deployment were
 * checked by hand on 2026-12-31.
 */
const FAKE_PNPM = `#!/usr/bin/env bash
echo "$*" >> "$FAKE_DIR/calls"
case "$3" in
  deploy) cat "$FAKE_DIR/output"; exit "$(cat "$FAKE_DIR/deploy-status")" ;;
  api)
    look="$(head -n 1 "$FAKE_DIR/looks")"
    if [ "$(wc -l < "$FAKE_DIR/looks")" -gt 1 ]; then
      tail -n +2 "$FAKE_DIR/looks" > "$FAKE_DIR/rest" && mv "$FAKE_DIR/rest" "$FAKE_DIR/looks"
    fi
    [ "$look" = 'lookup fails' ] && exit 1
    printf '%s\\n' "$look" ;;
esac
`;

const FAKE_SLEEP = `#!/usr/bin/env bash
echo "$1" >> "$FAKE_DIR/sleeps"
`;

describe('the production deploy script', () => {
  let directory = '';

  beforeEach(() => {
    directory = mkdtempSync(path.join(tmpdir(), 'deploy-production-'));
    for (const [name, source] of Object.entries({ pnpm: FAKE_PNPM, sleep: FAKE_SLEEP })) {
      writeFileSync(path.join(directory, name), source);
      chmodSync(path.join(directory, name), 0o755);
    }
  });

  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  /** Runs the script as the workflow does: by its path, so it has to be executable. */
  const deploy = (looks: readonly Look[], options: DeployOptions = {}): DeployRun => {
    const { output = `https://${HOST}\n`, deployStatus = 0 } = options;
    const file = (name: string): string => path.join(directory, name);
    const lines = (name: string): string[] => readFileSync(file(name), 'utf8').split('\n').filter(Boolean);
    const answers = looks.map((look) => (typeof look === 'string' ? look : JSON.stringify(look)));
    writeFileSync(file('looks'), `${answers.join('\n')}\n`);
    writeFileSync(file('output'), output);
    writeFileSync(file('deploy-status'), String(deployStatus));
    for (const name of ['summary', 'calls', 'sleeps']) {
      writeFileSync(file(name), '');
    }

    const { status, stdout } = spawnSync(SCRIPT, {
      encoding: 'utf8',
      timeout: 5_000,
      env: {
        ...process.env,
        FAKE_DIR: directory,
        GITHUB_STEP_SUMMARY: file('summary'),
        PATH: `${directory}:${process.env.PATH ?? ''}`,
        VERCEL_ORG_ID: 'team_test',
      },
    });

    return {
      status,
      stdout,
      summary: readFileSync(file('summary'), 'utf8'),
      calls: lines('calls'),
      sleeps: lines('sleeps'),
    };
  };

  it('passes once production serves the deployment, and names it in the summary', () => {
    const { status, summary } = deploy([BUILDING, LIVE]);

    expect({ status, summary }).toEqual({ status: 0, summary: `Deployed https://${HOST}\n` });
  });

  it('reads the URL out of the JSON the CLI prints in some non-interactive runs', () => {
    const output = JSON.stringify({ deployment: { url: `https://${HOST}`, readyState: 'QUEUED' } });

    expect(deploy([LIVE], { output }).summary).toBe(`Deployed https://${HOST}\n`);
  });

  it('starts one production deployment without prompts or waiting, then looks it up in the team', () => {
    const { calls } = deploy([BUILDING, LIVE]);

    expect(calls.map((call) => call.replace(/^dlx vercel@\S+ /, ''))).toEqual([
      'deploy --prod --yes --no-wait',
      LOOKUP,
      LOOKUP,
    ]);
  });

  // A version is immutable once on npm; a bare `vercel` would run whatever is
  // latest at deploy time. Same reasoning as SHA-pinned actions.
  it('runs one exact version of the Vercel CLI', () => {
    const { calls } = deploy([LIVE]);
    const versions = new Set(calls.map((call) => call.split(' ').at(1)));

    expect([...versions]).toEqual([expect.stringMatching(/^vercel@\d+\.\d+\.\d+$/)]);
  });

  // Vercel blocked the merge of PR #25 at once, and the job waited out its
  // fifteen minutes and said only "The operation was canceled".
  it("fails on a blocked deployment at the first look, with Vercel's reason", () => {
    const { status, stdout, sleeps, summary } = deploy([BLOCKED]);

    expect({ status, sleeps, summary }).toEqual({ status: 1, sleeps: [], summary: '' });
    expect(stdout).toContain(BLOCKED_ERROR);
  });

  // The CLI prints the URL and then exits 1 for a deployment that is created
  // blocked; its own message is "Your deployment failed. Please retry later".
  it("gives Vercel's reason even when the CLI itself fails after printing the URL", () => {
    const { status, stdout } = deploy([BLOCKED], { deployStatus: 1 });

    expect(status).toBe(1);
    expect(stdout).toContain(BLOCKED_ERROR);
  });

  it.each(['ERROR', 'CANCELED'])('fails when the deployment ends as %s', (readyState) => {
    const { status, stdout } = deploy([BUILDING, { readyState, readyStateReason: '' }]);

    expect(status).toBe(1);
    expect(stdout).toContain(`::error title=Vercel deployment ${readyState}::Vercel gave no reason.`);
  });

  // The runner reads `::…::` at the start of a line as a command, and decodes
  // `%0A` into a line break.
  it('keeps the reason on one line of the log', () => {
    const { stdout } = deploy([{ readyState: 'BLOCKED', readyStateReason: 'One\n::warning::two %0A three' }]);

    expect(stdout).toContain('BLOCKED::One ::warning::two %250A three\n');
  });

  // `READY` alone means built, not served.
  it('waits ten seconds between looks until a ready deployment is promoted', () => {
    const { status, sleeps } = deploy([BUILDING, { readyState: 'READY', readySubstate: 'STAGED' }, LIVE]);

    expect({ status, sleeps }).toEqual({ status: 0, sleeps: ['10', '10'] });
  });

  it('fails when the domain could not be pointed at a ready deployment', () => {
    const { status, stdout } = deploy([{ readyState: 'READY', aliasError: { message: 'The domain is taken.' } }]);

    expect(status).toBe(1);
    expect(stdout).toContain('::error title=Vercel domain not updated::The domain is taken.');
  });

  it('rides out any number of useless answers that are not in a row', () => {
    const looks = Array.from({ length: 6 }, (): Look[] => ['lookup fails', BUILDING]).flat();

    expect(deploy([...looks, LIVE]).status).toBe(0);
  });

  // An answer with no state must count too, or the job is back to waiting for
  // its timeout in silence.
  it.each<[string, Look]>([
    ['a failed call', 'lookup fails'],
    ['text that is no JSON', 'not JSON'],
    ['a deployment without a state', {}],
  ])('gives up after five answers in a row that are %s', (_, look) => {
    const { status, stdout, calls } = deploy([look]);

    expect({ status, looks: calls.length - 1 }).toEqual({ status: 1, looks: 5 });
    expect(stdout).toContain('::error title=Deployment state unknown::');
  });

  it.each([0, 1])(
    'fails without a lookup, showing what the CLI said, when it prints no URL and exits %i',
    (deployStatus) => {
      const { status, stdout, calls } = deploy([LIVE], { output: 'Not authorized\n', deployStatus });

      expect({ status, calls }).toEqual({ status: 1, calls: [expect.stringContaining(' deploy --prod')] });
      expect(stdout).toContain('Not authorized');
    }
  );
});
