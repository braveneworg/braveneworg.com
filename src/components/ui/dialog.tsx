/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { type ReactNode, useEffect, useId, useRef } from 'react';

import { X } from 'lucide-react';

import { cn } from '@/lib/utils';

interface DialogProps {
  open: boolean;
  /** Called after the dialog closed, from the button, Escape, or `open` turning false. */
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}

/**
 * The native `<dialog>`, opened with `showModal()`: the browser traps focus,
 * makes the page behind inert, and closes on Escape. The body mounts only
 * while open, so whatever it loads (a payment form) starts on open.
 */
export function Dialog({ open, onClose, title, children, className }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;

    if (!element) {
      return;
    }

    if (open && !element.open) {
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-modal="true"
      onClose={onClose}
      className={cn(
        'text-ink m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg bg-white p-0 shadow-2xl backdrop:bg-[#0b2545]/60',
        className
      )}
    >
      <div className="border-line flex items-start justify-between gap-4 border-b p-5">
        <h2 id={titleId} className="font-display text-19 leading-snug font-bold md:text-2xl">
          {title}
        </h2>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label="Close"
          className="text-muted hover:text-ink focus-visible:outline-accent -m-2 rounded-md p-2 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div className="p-5">{open ? children : null}</div>
    </dialog>
  );
}
