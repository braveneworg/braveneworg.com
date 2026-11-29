/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useEffect } from 'react';

import { keyEventForLink, sendKeyEvent } from '@/lib/key-events';

/**
 * Sends the key event of every press on a link that is one: a phone number,
 * an email address, the audit page, the quote page (`keyEventForLink`).
 * `GoogleAnalytics` mounts it only beside the Google tag, so a visitor who
 * has not allowed analytics has no listener at all.
 *
 * One listener on the document, so a link counts wherever it is drawn: the
 * header, the sticky bar, a block, text an editor wrote. No link is marked
 * for it and none has a handler of its own. A click is what a mouse, a
 * finger and the Enter key all end in. It is heard on its way down, before
 * the link hears it, so a link that stops the press (or, while audits are
 * full, the intercept that opens the waitlist in its place) is still
 * counted: the visitor pressed it.
 */
export const KeyEventClicks = () => {
  useEffect(() => {
    const onClick = ({ target }: MouseEvent): void => {
      const link = target instanceof Element ? target.closest<HTMLAnchorElement>('a[href]') : null;
      const event = link ? keyEventForLink(link.href, globalThis.location.href) : undefined;

      if (event) {
        sendKeyEvent(event);
      }
    };

    document.addEventListener('click', onClick, true);

    return () => document.removeEventListener('click', onClick, true);
  }, []);

  return null;
};
