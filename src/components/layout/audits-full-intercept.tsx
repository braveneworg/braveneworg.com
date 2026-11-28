/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { lazy, Suspense, useEffect, useState } from 'react';

import { Dialog } from '@/components/ui/dialog';
import { isAuditHref } from '@/lib/audit-cta';

// Loaded when the dialog first opens, not with the page: the waitlist form
// brings React Hook Form and Zod, and this island is on every page while
// audits are full.
const AuditsFull = lazy(async () => {
  const { AuditsFull: Component } = await import('@/components/forms/audits-full');

  return { default: Component };
});

const PRIMARY_BUTTON = 0;

/** A press the visitor made to open the link somewhere else: a new tab, a new window, a download. */
const leavesThisTab = ({ button, metaKey, ctrlKey, shiftKey, altKey }: MouseEvent, link: HTMLAnchorElement): boolean =>
  button !== PRIMARY_BUTTON ||
  metaKey ||
  ctrlKey ||
  shiftKey ||
  altKey ||
  link.hasAttribute('download') ||
  (link.target !== '' && link.target !== '_self');

/** The link a press landed in, when it leads to the audit page and would open in this tab. */
const auditLinkFor = (event: MouseEvent): HTMLAnchorElement | null => {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;

  return link && !leavesThisTab(event, link) && isAuditHref(link.href, globalThis.location.href) ? link : null;
};

interface AuditsFullInterceptProps {
  /** The owner's heading, which titles the dialog. */
  heading: string;
  message: string;
  turnstileSiteKey: string;
  nonce?: string;
}

/**
 * Rendered by the layout only while audits are full. Every link to the
 * audit page then opens the waitlist in a dialog instead, and the address in
 * the browser stays where it was.
 *
 * The links stay plain links, so nothing about them changes for a crawler, a
 * browser without JavaScript or a press meant for a new tab: those reach the
 * audit page, which shows the full state itself. One listener on the
 * document catches the press on its way down, before the link hears it,
 * because Next's link gives way only to a press that is already cancelled.
 * It cancels the navigation and nothing else: the press still reaches the
 * link's own handlers, which is how the phone menu closes.
 */
export const AuditsFullIntercept = ({ heading, message, turnstileSiteKey, nonce }: AuditsFullInterceptProps) => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const intercept = (event: MouseEvent): void => {
      if (auditLinkFor(event)) {
        event.preventDefault();
        setOpen(true);
      }
    };

    document.addEventListener('click', intercept, true);

    return () => document.removeEventListener('click', intercept, true);
  }, []);

  return (
    <Dialog open={open} onClose={() => setOpen(false)} title={heading}>
      <Suspense fallback={<output className="text-muted block">Loading…</output>}>
        <AuditsFull message={message} turnstileSiteKey={turnstileSiteKey} nonce={nonce} />
      </Suspense>
    </Dialog>
  );
};
