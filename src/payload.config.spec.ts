/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { LexicalRichTextAdapter } from '@payloadcms/richtext-lexical';
import type { VercelBlobStorageOptions } from '@payloadcms/storage-vercel-blob';
import type { Config, EmailAdapter, SanitizedConfig } from 'payload';

import { payloadEmail } from '@/lib/payload-email';

const { emailAdapter, vercelBlobStorage } = vi.hoisted(() => ({
  emailAdapter: vi.fn() as unknown as EmailAdapter,
  vercelBlobStorage: vi.fn(
    (_options: VercelBlobStorageOptions) =>
      (config: Config): Config =>
        config
  ),
}));

vi.mock('@payloadcms/storage-vercel-blob', () => ({ vercelBlobStorage }));
vi.mock('@/lib/payload-email', () => ({ payloadEmail: vi.fn(() => emailAdapter) }));

let config: SanitizedConfig | undefined;
let options: VercelBlobStorageOptions | undefined;
let emailEnv: Parameters<typeof payloadEmail>[0] | undefined;

// The config is built once. Mocks are reset before each test, so keep what it
// passed.
beforeAll(async () => {
  vi.stubEnv('VERCEL_ENV', 'development');
  vi.stubEnv('DEV_BLOB_READ_WRITE_TOKEN', 'vercel_blob_rw_store1_placeholder');
  config = await (await import('./payload.config')).default;
  [[options]] = vercelBlobStorage.mock.calls;
  [[emailEnv]] = vi.mocked(payloadEmail).mock.calls;
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe('payload config media storage', () => {
  // Public URLs on Blob's CDN, with no function in the path.
  it('serves media straight from the Blob store under media/', () => {
    expect({ collections: options?.collections, token: options?.token }).toEqual({
      collections: { media: { prefix: 'media', disablePayloadAccessControl: true } },
      token: 'vercel_blob_rw_store1_placeholder',
    });
  });

  // The browser sends the original to Blob, past Vercel's 4.5 MB body limit.
  it('uploads from the browser', () => {
    expect(options?.clientUploads).toBe(true);
  });

  // The adapter defaults sizes to a year but passes nothing for client
  // uploads, so the original would get Vercel Blob's one-month default.
  it('caches every upload, the original included, for a year', () => {
    expect(options?.cacheControlMaxAge).toBe(31_536_000);
  });

  it('keeps the media schema the same with or without a token', () => {
    expect(options?.alwaysInsertFields).toBe(true);
  });
});

describe('payload config email', () => {
  // Password resets and anything else Payload sends itself.
  it('takes its email adapter from the environment', () => {
    expect(emailEnv).toBe(process.env);
  });

  it('sends with that adapter', () => {
    expect(config?.email).toBe(emailAdapter);
  });
});

// Owner decision (2026-11-21): where a link opens is read from its address, so the editor no longer asks.
describe('payload config rich text editor', () => {
  /** The names of the fields the link drawer shows, from the editor the config built. */
  const linkDrawerFields = (): (string | undefined)[] => {
    const editor = config?.editor as LexicalRichTextAdapter | undefined;
    const drawer = editor?.editorConfig.resolvedFeatureMap
      .get('link')
      ?.generateSchemaMap?.({} as never)
      ?.get('fields');
    const fields = drawer !== undefined && 'fields' in drawer ? drawer.fields : [];

    return fields.map((field) => ('name' in field ? field.name : undefined));
  };

  // The whole drawer, so a lookup that found nothing cannot pass for a drawer without the box.
  it('shows the link drawer without its "Open in new tab" box', () => {
    expect(linkDrawerFields()).toEqual(['text', 'linkType', 'url', 'doc']);
  });

  // The link feature is restated, not the feature list: the editor keeps every default feature.
  it('keeps the editor’s other features', () => {
    const editor = config?.editor as LexicalRichTextAdapter | undefined;

    expect([...(editor?.editorConfig.resolvedFeatureMap.keys() ?? [])]).toEqual(
      expect.arrayContaining(['bold', 'heading', 'link', 'unorderedList', 'upload'])
    );
  });
});
