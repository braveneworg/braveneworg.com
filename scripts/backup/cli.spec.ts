import { blobEnvironment, mergeEnv, parseBackupArgs, resolveBackupDir, timestampSlug } from './cli';

describe('parseBackupArgs', () => {
  it('defaults the env file to .env and takes no positional', () => {
    expect(parseBackupArgs([], { positional: 'none', flags: [] })).toEqual({
      ok: true,
      args: { envFile: '.env', positional: undefined, flags: {} },
    });
  });

  it('reads --env and the boolean flags the caller declares', () => {
    const result = parseBackupArgs(['--env', '.env.production.local', '--allow-remote', 'dump.archive.gz'], {
      positional: 'required',
      flags: ['allow-remote'],
    });

    expect(result).toEqual({
      ok: true,
      args: {
        envFile: '.env.production.local',
        positional: 'dump.archive.gz',
        flags: { 'allow-remote': true },
      },
    });
  });

  it('reports an undeclared flag instead of ignoring it', () => {
    expect(parseBackupArgs(['--overwrite'], { positional: 'none', flags: [] })).toMatchObject({
      ok: false,
      error: expect.stringContaining('--overwrite'),
    });
  });

  it('requires the positional when the caller says so', () => {
    expect(parseBackupArgs([], { positional: 'required', flags: [] })).toEqual({
      ok: false,
      error: 'Expected the path of an archive as the one positional argument.',
    });
  });

  it('refuses a positional the caller did not ask for', () => {
    expect(parseBackupArgs(['stray'], { positional: 'none', flags: [] })).toMatchObject({ ok: false });
  });
});

describe('mergeEnv', () => {
  it('lets the env file override the process environment', () => {
    const merged = mergeEnv(
      { VERCEL_ENV: 'development', HOME: '/Users/me' },
      'VERCEL_ENV="production"\nDATABASE_URL=mongodb://x/db\n'
    );

    expect(merged).toEqual({ VERCEL_ENV: 'production', HOME: '/Users/me', DATABASE_URL: 'mongodb://x/db' });
  });

  it('does not mutate the environment it was given', () => {
    const base = { A: '1' };

    mergeEnv(base, 'A=2');

    expect(base).toEqual({ A: '1' });
  });
});

describe('resolveBackupDir', () => {
  it('defaults to the backups folder beside the project', () => {
    expect(resolveBackupDir({}, '/Users/me')).toBe('/Users/me/projects/braveneworg/backups');
  });

  it('honours BACKUP_DIR and expands a leading tilde', () => {
    expect(resolveBackupDir({ BACKUP_DIR: '/Volumes/ext/bno' }, '/Users/me')).toBe('/Volumes/ext/bno');
    expect(resolveBackupDir({ BACKUP_DIR: '~/bno-backups' }, '/Users/me')).toBe('/Users/me/bno-backups');
  });

  it('treats an empty BACKUP_DIR as unset', () => {
    expect(resolveBackupDir({ BACKUP_DIR: '' }, '/Users/me')).toBe('/Users/me/projects/braveneworg/backups');
  });
});

describe('timestampSlug', () => {
  it('renders a UTC instant that is safe in a filename', () => {
    expect(timestampSlug(new Date('2026-11-08T14:05:33.123Z'))).toBe('2026-11-08T14-05-33Z');
  });
});

describe('blobEnvironment', () => {
  it('mirrors the selector in src/lib/blob-token.ts', () => {
    expect(blobEnvironment({})).toBe('development');
    expect(blobEnvironment({ VERCEL_ENV: '' })).toBe('development');
    expect(blobEnvironment({ VERCEL_ENV: 'preview' })).toBe('preview');
    expect(blobEnvironment({ VERCEL_ENV: 'production' })).toBe('production');
  });
});
