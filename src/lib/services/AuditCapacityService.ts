import 'server-only';

import { auditsFull, type CapacityStanding, type FullNotice } from '@/lib/audit-capacity';
import { AuditCapacityRepository } from '@/lib/repositories/AuditCapacityRepository';
import { getPayloadClient } from '@/lib/repositories/payload-client';

/** What a visitor reads when every slot is held; nothing while one is free. */
const noticeFor = ({ heading, message, ...standing }: CapacityStanding): FullNotice | null =>
  auditsFull(standing) ? { heading, message } : null;

/** Logs through Payload's logger, the one sink here; if Payload itself is down, nothing can log. */
const logError = async (details: object, message: string): Promise<void> => {
  try {
    (await getPayloadClient()).logger.error(details, message);
  } catch {
    // Payload is unavailable; the page still renders.
  }
};

/**
 * Whether audits are full, asked two ways. Both answer with the owner's
 * heading and message when they are, and `null` while a slot is free.
 */
export const AuditCapacityService = {
  /**
   * For rendering: the layout and the audit page ask on every request, so
   * the answer is cached. It can be out of date for a moment; nothing is
   * stored or charged on it. For the same reason a read that fails renders
   * as open instead of failing every page of the site: the worst a wrong
   * "open" does is show a form whose action then asks `fullNow`.
   */
  full: async (): Promise<FullNotice | null> => {
    try {
      return noticeFor(await AuditCapacityRepository.cachedStanding());
    } catch (error) {
      await logError({ err: error }, 'Audit capacity could not be read; rendering as open');

      return null;
    }
  },

  /**
   * For enforcement: read fresh, before a request is stored or a Checkout
   * Session opened. A failed read is the caller's failure: nothing is stored
   * or charged on a guess.
   */
  fullNow: async (): Promise<FullNotice | null> => noticeFor(await AuditCapacityRepository.standing()),
};
