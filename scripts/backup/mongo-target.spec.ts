/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { parseMongoTarget } from './mongo-target';

describe('parseMongoTarget', () => {
  it('reads the database and host of a local connection string', () => {
    expect(parseMongoTarget('mongodb://localhost:27017/braveneworg')).toEqual({
      ok: true,
      target: {
        database: 'braveneworg',
        hosts: ['localhost:27017'],
        isLocal: true,
        label: 'braveneworg @ localhost:27017',
      },
    });
  });

  it('redacts credentials from an Atlas connection string', () => {
    const result = parseMongoTarget('mongodb+srv://owner:s3cret@cluster0.abc.mongodb.net/bno?retryWrites=true');

    expect(result).toEqual({
      ok: true,
      target: {
        database: 'bno',
        hosts: ['cluster0.abc.mongodb.net'],
        isLocal: false,
        label: 'bno @ cluster0.abc.mongodb.net',
      },
    });
  });

  it('treats a replica-set list as local only when every host is loopback', () => {
    expect(parseMongoTarget('mongodb://127.0.0.1:27017,localhost:27018/db').ok && true).toBe(true);
    expect(parseMongoTarget('mongodb://127.0.0.1:27017,localhost:27018/db')).toMatchObject({
      target: { isLocal: true },
    });
    expect(parseMongoTarget('mongodb://127.0.0.1:27017,db.example.com:27017/db')).toMatchObject({
      target: { isLocal: false },
    });
  });

  it('accepts the IPv6 loopback as local', () => {
    expect(parseMongoTarget('mongodb://[::1]:27017/db')).toMatchObject({ target: { isLocal: true } });
  });

  it('refuses a connection string with no database, since the backup is named after it', () => {
    expect(parseMongoTarget('mongodb://localhost:27017')).toEqual({
      ok: false,
      error: 'DATABASE_URL names no database; the backup is named after the database, so one is required.',
    });
    expect(parseMongoTarget('mongodb://localhost:27017/?authSource=admin')).toMatchObject({ ok: false });
  });

  it('refuses anything that is not a MongoDB connection string', () => {
    expect(parseMongoTarget('postgres://localhost/db')).toEqual({
      ok: false,
      error: 'DATABASE_URL is not a MongoDB connection string (expected mongodb:// or mongodb+srv://).',
    });
    expect(parseMongoTarget('')).toMatchObject({ ok: false });
  });

  it('never echoes the password in any field', () => {
    const result = parseMongoTarget('mongodb://owner:hunter2@db.example.com:27017/bno');

    expect(JSON.stringify(result)).not.toContain('hunter2');
  });
});
