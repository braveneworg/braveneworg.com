/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { Field } from 'payload';

import { authenticatedOrPublished } from '@/lib/access/authenticatedOrPublished';
import { validateWebsite } from '@/lib/fields/link';

import { CaseStudies } from './CaseStudies';

const fieldNamed = (name: string): Field | undefined =>
  CaseStudies.fields.find((field) => 'name' in field && field.name === name);

describe('CaseStudies collection', () => {
  it('uses the case-studies slug', () => {
    expect(CaseStudies.slug).toBe('case-studies');
  });

  it('is readable by visitors only once published', () => {
    expect(CaseStudies.access?.read).toBe(authenticatedOrPublished);
  });

  it('autosaves drafts every 375 ms for live preview', () => {
    expect(CaseStudies.versions).toEqual({ drafts: { autosave: { interval: 375 } } });
  });

  it('records before-and-after metrics and links testimonials', () => {
    expect([fieldNamed('metrics')?.type, fieldNamed('testimonials')]).toMatchObject([
      'array',
      { type: 'relationship', relationTo: 'testimonials', hasMany: true },
    ]);
  });

  it("only stores a full https address for the client's site", () => {
    expect(fieldNamed('website')).toMatchObject({ validate: validateWebsite });
  });

  // The Work page pictures each site on a desktop, beside its summary; the phone screenshot stays the hero's.
  it('takes a desktop screenshot of the site as well as the phone one', () => {
    expect([fieldNamed('heroImage'), fieldNamed('desktopImage')]).toMatchObject([
      { type: 'upload', relationTo: 'media' },
      { type: 'upload', relationTo: 'media' },
    ]);
  });

  it('wires live preview and the Preview button', () => {
    expect([typeof CaseStudies.admin?.livePreview?.url, typeof CaseStudies.admin?.preview]).toEqual([
      'function',
      'function',
    ]);
  });
});
