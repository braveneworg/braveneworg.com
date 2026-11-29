/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useEffect, useRef } from 'react';

import Link from 'next/link';

import { Button } from '@/components/ui/button';
import type { AnalyticsChoice } from '@/lib/analytics-consent';

interface ConsentBannerProps {
  /**
   * The visitor opened it from the footer's "Cookie settings" to change an
   * earlier answer. It then takes the focus, Escape puts it away, and the
   * focus goes back to where it came from.
   */
  reopened?: boolean;
  onChoose: (choice: AnalyticsChoice) => void;
  /** Put away without an answer; only a reopened banner can be. */
  onDismiss: () => void;
}

/**
 * The one question asked before Google Analytics loads. Not a dialog: the
 * page stays usable behind it, and both answers are a button of the same
 * size. Below `lg` it is a strip on top of the Call / Get-audit bar, which is
 * 80px tall under its hairline; from `lg` up it is a card in the corner.
 * `data-consent-banner` is what the layout pads its scroll area for.
 *
 * The server sends it to every visitor, so a new one meets it in the first
 * paint. A script hides it before that paint from a visitor who answered
 * (`hideAnsweredBanner`), which is the `hidden` React is told not to mind,
 * and it is left off a page whose scripts do not run, where its buttons
 * would do nothing.
 */
export const ConsentBanner = ({ reopened = false, onChoose, onDismiss }: ConsentBannerProps) => {
  const region = useRef<HTMLElement>(null);
  const cameFrom = useRef<Element | null>(null);

  const handBackFocus = (): void => {
    if (cameFrom.current instanceof HTMLElement) {
      cameFrom.current.focus();
    }
  };

  // A reopened banner takes the focus and remembers where it came from.
  useEffect(() => {
    if (reopened) {
      cameFrom.current = document.activeElement;
      region.current?.focus();
    }
  }, [reopened]);

  // Escape puts a reopened banner away while the focus is still inside it.
  // The listener is on the document because a region is not an interactive
  // element and takes no key handler of its own.
  useEffect(() => {
    if (!reopened) {
      return;
    }

    const onKeyDown = ({ key }: KeyboardEvent): void => {
      if (key === 'Escape' && region.current?.contains(document.activeElement)) {
        onDismiss();
        handBackFocus();
      }
    };

    document.addEventListener('keydown', onKeyDown);

    return () => document.removeEventListener('keydown', onKeyDown);
  }, [reopened, onDismiss]);

  const choose = (choice: AnalyticsChoice): void => {
    onChoose(choice);
    handBackFocus();
  };

  return (
    <section
      ref={region}
      tabIndex={-1}
      aria-label="Analytics cookies"
      data-consent-banner
      suppressHydrationWarning
      className="border-line text-13 text-muted focus-visible:outline-accent lg:shadow-lift fixed inset-x-0 bottom-20 z-30 flex flex-col gap-3 border-t bg-white px-4 py-3.5 focus-visible:outline-2 focus-visible:-outline-offset-2 md:flex-row md:items-center md:gap-6 md:px-6 md:text-sm lg:inset-x-auto lg:bottom-4 lg:left-4 lg:max-w-sm lg:flex-col lg:items-stretch lg:gap-4 lg:rounded-lg lg:border lg:p-5 print:hidden noscript:hidden"
    >
      <p>
        <span className="text-ink font-bold">May we count your visit?</span> Google Analytics shows us which pages get
        read. It sets cookies only if you allow it.{' '}
        <Link
          href="/privacy"
          className="text-ink decoration-line focus-visible:outline-accent underline underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Privacy policy
        </Link>
      </p>
      <div className="grid shrink-0 grid-cols-2 gap-2.5">
        <Button size="sm" variant="secondary" onClick={() => choose('denied')}>
          No thanks
        </Button>
        <Button size="sm" onClick={() => choose('granted')}>
          Allow
        </Button>
      </div>
    </section>
  );
};
