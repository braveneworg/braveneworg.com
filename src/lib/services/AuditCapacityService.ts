import 'server-only';

import { auditsFull, type CapacityStanding, type FullNotice } from '@/lib/audit-capacity';
import { AuditCapacityRepository } from '@/lib/repositories/AuditCapacityRepository';

/** What a visitor reads when every slot is held; nothing while one is free. */
const noticeFor = ({ heading, message, ...standing }: CapacityStanding): FullNotice | null =>
  auditsFull(standing) ? { heading, message } : null;

/**
 * Whether audits are full, asked two ways. Both answer with the owner's
 * heading and message when they are, and `null` while a slot is free.
 */
export const AuditCapacityService = {
  /**
   * For rendering: the layout and the audit page ask on every request, so
   * the answer is cached. It can be out of date for a moment; nothing is
   * stored or charged on it.
   */
  full: async (): Promise<FullNotice | null> => noticeFor(await AuditCapacityRepository.cachedStanding()),

  /** For enforcement: read fresh, before a request is stored or a Checkout Session opened. */
  fullNow: async (): Promise<FullNotice | null> => noticeFor(await AuditCapacityRepository.standing()),
};
