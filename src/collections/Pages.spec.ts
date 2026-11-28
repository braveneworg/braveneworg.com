/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { BlocksField, Field } from 'payload';

import { layoutBlocks } from '@/blocks';
import { authenticated } from '@/lib/access/authenticated';
import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';

import { Pages } from './Pages';

const fieldNamed = (name: string): Field | undefined =>
  Pages.fields.find((field) => 'name' in field && field.name === name);

describe('Pages collection', () => {
  it('is readable by visitors only once published', () => {
    expect(Pages.access).toEqual({
      read: authenticatedOrPublished,
      create: authenticated,
      update: authenticated,
      delete: authenticated,
    });
  });

  it('autosaves drafts every 375 ms for live preview', () => {
    expect(Pages.versions).toEqual({ drafts: { autosave: { interval: 375 } } });
  });

  it('builds its layout from every block, with at least one', () => {
    const layout = fieldNamed('layout') as BlocksField;

    expect({ blocks: layout.blocks, minRows: layout.minRows, required: layout.required }).toEqual({
      blocks: layoutBlocks,
      minRows: 1,
      required: true,
    });
  });

  it('has a slug and a title', () => {
    expect([fieldNamed('title')?.type, fieldNamed('slug')?.type]).toEqual(['text', 'text']);
  });

  it('wires live preview and the Preview button', () => {
    expect([typeof Pages.admin?.livePreview?.url, typeof Pages.admin?.preview]).toEqual(['function', 'function']);
  });

  it('revalidates on change and delete', () => {
    expect([Pages.hooks?.afterChange?.length, Pages.hooks?.afterDelete?.length]).toEqual([1, 1]);
  });
});
