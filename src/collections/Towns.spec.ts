/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field } from 'payload';

import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';

import { Towns } from './Towns';

const fieldNamed = (name: string): Field | undefined =>
  Towns.fields.find((field) => 'name' in field && field.name === name);

describe('Towns collection', () => {
  it('is readable by visitors only once published', () => {
    expect(Towns.access?.read).toBe(authenticatedOrPublished);
  });

  it('autosaves drafts every 375 ms for live preview', () => {
    expect(Towns.versions).toEqual({ drafts: { autosave: { interval: 375 } } });
  });

  it('is titled by the town name', () => {
    expect([Towns.admin?.useAsTitle, fieldNamed('name')]).toMatchObject(['name', { type: 'text', required: true }]);
  });

  it('links local proof from case studies', () => {
    expect(fieldNamed('caseStudies')).toMatchObject({
      type: 'relationship',
      relationTo: 'case-studies',
      hasMany: true,
    });
  });

  // What makes one town's page that town's: a heading and copy of its own, between the hero and the packages.
  it("takes the town's own heading and copy", () => {
    expect([fieldNamed('localHeading'), fieldNamed('localBody')]).toMatchObject([
      { type: 'text' },
      { type: 'richText' },
    ]);
  });

  // The town first, then one of its neighbourhoods; the page lays out two and no more.
  it('takes up to two photographs, each an upload with a caption that names the place', () => {
    expect(fieldNamed('photos')).toMatchObject({
      type: 'array',
      maxRows: 2,
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'caption', type: 'text', required: true },
      ],
    });
  });

  it('wires live preview and the Preview button', () => {
    expect([typeof Towns.admin?.livePreview?.url, typeof Towns.admin?.preview]).toEqual(['function', 'function']);
  });
});
