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

  it('wires live preview and the Preview button', () => {
    expect([typeof Towns.admin?.livePreview?.url, typeof Towns.admin?.preview]).toEqual(['function', 'function']);
  });
});
