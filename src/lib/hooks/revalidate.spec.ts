/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { revalidatePath, revalidateTag } from 'next/cache';

import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload';

import { servicePath } from '@/lib/routes';

import {
  revalidateAfterChange,
  revalidateAfterDelete,
  revalidateAuditCapacityAfterChange,
  revalidateAuditCapacityAfterDelete,
  revalidateGlobal,
} from './revalidate';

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

const PAID_AT = '2026-11-08T17:05:00.000Z';
const UNPAID = { id: 'a1', status: 'new', payment: { payToken: 'tok' } };
const HOLDING = { id: 'a1', status: 'new', payment: { payToken: 'tok', paidAt: PAID_AT } };

describe('revalidateAuditCapacityAfterChange', () => {
  const change = (doc: object, previousDoc: object | undefined, context: Record<string, unknown> = {}): unknown =>
    revalidateAuditCapacityAfterChange({ doc, previousDoc, context } as unknown as ChangeArgs);

  // The webhook's write: an unpaid request becomes a Paid Audit and takes a slot.
  it('expires the standing when a payment makes a request hold a slot', () => {
    change(HOLDING, UNPAID);

    expect(vi.mocked(revalidateTag).mock.calls).toEqual([['audit-capacity', { expire: 0 }]]);
  });

  // The owner's write: Audit sent, Won or Lost frees the slot.
  it('expires the standing when a status change frees a slot', () => {
    change({ ...HOLDING, status: 'audit-sent' }, HOLDING);

    expect(vi.mocked(revalidateTag).mock.calls).toEqual([['audit-capacity', { expire: 0 }]]);
  });

  it('expires the standing when a freed slot is taken back', () => {
    change({ ...HOLDING, status: 'contacted' }, { ...HOLDING, status: 'lost' });

    expect(vi.mocked(revalidateTag).mock.calls).toEqual([['audit-capacity', { expire: 0 }]]);
  });

  // Every form submission and every saved Checkout Session is a write too;
  // none of them moves the count, so none of them touches the cache.
  it.each([
    ['a new unpaid request', UNPAID, undefined],
    ['a remembered Checkout Session', { ...UNPAID, payment: { payToken: 'tok', checkoutSessionId: 'cs_1' } }, UNPAID],
    ['a Paid Audit moving from New to Contacted', { ...HOLDING, status: 'contacted' }, HOLDING],
    ['an unpaid request moving to Lost', { ...UNPAID, status: 'lost' }, UNPAID],
    ['a note on a delivered audit', { ...HOLDING, status: 'won' }, { ...HOLDING, status: 'audit-sent' }],
  ])('leaves the standing alone for %s', (_name, doc, previousDoc) => {
    change(doc, previousDoc);

    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('does nothing when the caller sets context.disableRevalidate', () => {
    change(HOLDING, UNPAID, { disableRevalidate: true });

    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('returns the document unchanged', () => {
    expect(change(HOLDING, UNPAID)).toBe(HOLDING);
  });
});

describe('revalidateAuditCapacityAfterDelete', () => {
  const remove = (doc: object, context: Record<string, unknown> = {}): unknown =>
    revalidateAuditCapacityAfterDelete({ doc, context } as unknown as DeleteArgs);

  it('expires the standing when the deleted request held a slot', () => {
    remove(HOLDING);

    expect(vi.mocked(revalidateTag).mock.calls).toEqual([['audit-capacity', { expire: 0 }]]);
  });

  it('leaves the standing alone when the deleted request held none', () => {
    remove(UNPAID);

    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('does nothing when the caller sets context.disableRevalidate', () => {
    remove(HOLDING, { disableRevalidate: true });

    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('returns the document unchanged', () => {
    expect(remove(HOLDING)).toBe(HOLDING);
  });
});
