/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useEffect } from 'react';

/** The arrow box of an outside link (`OutsideLinkMark`), whose `::after` is the bubble. */
const MARK = '[data-tip]';

/** The arrow box of the outside link something is in, if it is in one. */
const markOf = (target: EventTarget | null): HTMLElement | null =>
  target instanceof Element ? (target.closest('a')?.querySelector<HTMLElement>(MARK) ?? null) : null;

/** A length the browser has resolved to pixels, or nothing where there is no such box. */
const pixels = (length: string): number => Number.parseFloat(length) || 0;

/**
 * How far down the screen a bubble may rise to. The header is pinned over
 * the page, and its frosted strip (its `::after`) hangs below its foot, so
 * a bubble in the page stops under the strip; one in the header itself
 * stops at the top of the screen.
 */
const ceilingFor = (mark: HTMLElement): number => {
  const header = document.querySelector('header');

  if (header === null || header.contains(mark)) {
    return 0;
  }

  const { height, marginTop } = globalThis.getComputedStyle(header, '::after');

  return header.getBoundingClientRect().bottom + pixels(marginTop) + pixels(height);
};

/**
 * Turns the bubble where its place above the arrow, right edge on the
 * arrow, would leave the screen: to start at the arrow when it would run off
 * the left, below the arrow when it would rise past the ceiling. The bubble
 * is laid out while hidden, so its size can be read before it shows.
 */
const place = (mark: HTMLElement): void => {
  const { width, height } = globalThis.getComputedStyle(mark, '::after');
  const { right, top } = mark.getBoundingClientRect();

  if (right - Number.parseFloat(width) < 0) {
    mark.dataset.tipSide = 'start';
  } else {
    delete mark.dataset.tipSide;
  }

  mark.toggleAttribute('data-tip-below', top - Number.parseFloat(height) < ceilingFor(mark));
};

/**
 * The one script behind the outside links' bubbles, mounted once by the
 * layout. The links are server-rendered and the bubble shows by CSS alone
 * (`outside-tip`, `globals.css`); this adds what CSS cannot do:
 *
 * - Escape hides the bubble that is open, without moving the pointer or the
 *   focus (WCAG 1.4.13). It stays hidden until the link is neither pointed
 *   at nor focused, and shows again on the next visit.
 * - A bubble that would leave the screen is turned to where it fits, measured
 *   when the pointer or the focus reaches its link.
 *
 * Without script the bubble still shows, in its usual place.
 */
export const OutsideLinkTips = () => {
  useEffect(() => {
    let hovered: HTMLElement | null = null;

    // The link the keyboard is on. Focus a press of the mouse left behind shows no bubble, so it is not counted.
    const focused = (): HTMLElement | null => markOf(document.querySelector('a:focus-visible'));

    const onPointerOver = ({ target }: PointerEvent): void => {
      const mark = markOf(target);

      if (mark !== null && mark !== hovered) {
        hovered = mark;
        place(mark);
      }
    };

    const onPointerOut = ({ relatedTarget }: PointerEvent): void => {
      if (hovered === null || markOf(relatedTarget) === hovered) {
        return;
      }

      if (focused() !== hovered) {
        delete hovered.dataset.tipDismissed;
      }

      hovered = null;
    };

    const onFocusIn = ({ target }: FocusEvent): void => {
      const mark = markOf(target);

      if (mark !== null) {
        place(mark);
      }
    };

    const onFocusOut = ({ target }: FocusEvent): void => {
      const mark = markOf(target);

      if (mark !== null && mark !== hovered) {
        delete mark.dataset.tipDismissed;
      }
    };

    const onKeyDown = ({ key }: KeyboardEvent): void => {
      if (key !== 'Escape') {
        return;
      }

      for (const mark of [hovered, focused()]) {
        mark?.toggleAttribute('data-tip-dismissed', true);
      }
    };

    document.addEventListener('pointerover', onPointerOver);
    document.addEventListener('pointerout', onPointerOut);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return null;
};
