import type { Access } from 'payload';

/**
 * Admin users, and only for a document whose status is still `draft`. What
 * deleting an invoice or an estimate asks: a sent one is cancelled, never
 * deleted, so the page its client was sent stays and says so.
 */
export const authenticatedDrafts: Access = ({ req: { user } }) => (user ? { status: { equals: 'draft' } } : false);
