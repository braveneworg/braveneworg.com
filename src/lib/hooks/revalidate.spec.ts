import { revalidatePath, revalidateTag } from 'next/cache';

import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload';

import { servicePath } from '@/lib/routes';

import { revalidateAfterChange, revalidateAfterDelete, revalidateGlobal } from './revalidate';

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

interface Doc {
  id: string;
  slug?: string;
  _status?: 'draft' | 'published';
}

type ChangeArgs = Parameters<CollectionAfterChangeHook>[0];
type DeleteArgs = Parameters<CollectionAfterDeleteHook>[0];
type GlobalArgs = Parameters<GlobalAfterChangeHook>[0];

const change = (doc: Doc, previousDoc: Doc | undefined, context: Record<string, unknown> = {}): unknown =>
  revalidateAfterChange({ tag: 'services', path: servicePath })({ doc, previousDoc, context } as unknown as ChangeArgs);

describe('revalidateAfterChange', () => {
  it('expires the collection tag at once when a document is published', () => {
    change({ id: '1', slug: 'launch-site', _status: 'published' }, undefined);

    expect(revalidateTag).toHaveBeenCalledWith('services', { expire: 0 });
  });

  it("revalidates the document's own path", () => {
    change({ id: '1', slug: 'launch-site', _status: 'published' }, undefined);

    expect(revalidatePath).toHaveBeenCalledWith('/services/launch-site');
  });

  it('revalidates the old path too when the slug changes', () => {
    change({ id: '1', slug: 'launch', _status: 'published' }, { id: '1', slug: 'launch-site', _status: 'published' });

    expect(vi.mocked(revalidatePath).mock.calls).toEqual([['/services/launch'], ['/services/launch-site']]);
  });

  it('skips a draft save, which changes nothing a visitor can see', () => {
    change({ id: '1', slug: 'launch-site', _status: 'draft' }, { id: '1', slug: 'launch-site', _status: 'draft' });

    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('revalidates when a published document is unpublished', () => {
    change({ id: '1', slug: 'launch-site', _status: 'draft' }, { id: '1', slug: 'launch-site', _status: 'published' });

    expect(revalidateTag).toHaveBeenCalledWith('services', { expire: 0 });
  });

  it('revalidates collections without drafts on every change', () => {
    revalidateAfterChange({ tag: 'testimonials' })({ doc: { id: '1' }, context: {} } as unknown as ChangeArgs);

    expect({ tag: vi.mocked(revalidateTag).mock.calls, path: vi.mocked(revalidatePath).mock.calls }).toEqual({
      tag: [['testimonials', { expire: 0 }]],
      path: [],
    });
  });

  it('does nothing when the caller sets context.disableRevalidate', () => {
    change({ id: '1', slug: 'launch-site', _status: 'published' }, undefined, { disableRevalidate: true });

    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('returns the document unchanged', () => {
    const doc = { id: '1', slug: 'launch-site', _status: 'published' as const };

    expect(change(doc, undefined)).toBe(doc);
  });
});

describe('revalidateAfterDelete', () => {
  const remove = (context: Record<string, unknown>): unknown =>
    revalidateAfterDelete({ tag: 'services', path: servicePath })({
      doc: { id: '1', slug: 'rebuild' },
      context,
    } as unknown as DeleteArgs);

  it("expires the tag and the deleted document's path", () => {
    remove({});

    expect({ tag: vi.mocked(revalidateTag).mock.calls, path: vi.mocked(revalidatePath).mock.calls }).toEqual({
      tag: [['services', { expire: 0 }]],
      path: [['/services/rebuild']],
    });
  });

  it('does nothing when the caller sets context.disableRevalidate', () => {
    remove({ disableRevalidate: true });

    expect(revalidateTag).not.toHaveBeenCalled();
  });
});

describe('revalidateGlobal', () => {
  const save = (context: Record<string, unknown>): unknown =>
    revalidateGlobal('header')({ doc: { navItems: [] }, context } as unknown as GlobalArgs);

  it('expires the global tag', () => {
    save({});

    expect(revalidateTag).toHaveBeenCalledWith('header', { expire: 0 });
  });

  it('does nothing when the caller sets context.disableRevalidate', () => {
    save({ disableRevalidate: true });

    expect(revalidateTag).not.toHaveBeenCalled();
  });
});
