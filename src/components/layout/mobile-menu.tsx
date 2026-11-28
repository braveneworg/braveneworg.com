/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useEffect, useId, useRef, useState } from 'react';

import { usePathname } from 'next/navigation';

import { AnyLink } from '@/components/ui/any-link';
import { isActivePath } from '@/lib/active-path';
import { cn } from '@/lib/utils';

import type { NavLink } from './site-header';

interface MobileMenuProps {
  navItems: NavLink[];
}

interface MenuIconProps {
  open: boolean;
}

/**
 * Three bars that tween into an X: the outer bars slide to the middle and
 * rotate, the middle one shrinks away. Drawn here rather than swapping
 * lucide's Menu and X, which cannot animate between each other.
 */
const MenuIcon = ({ open }: MenuIconProps) => {
  const bar = 'absolute left-0 h-0.5 w-6 rounded-full bg-current transition-all duration-300 ease-in-out';

  return (
    <span aria-hidden="true" className="relative block size-6">
      <span className={cn(bar, open ? 'top-[11px] rotate-45' : 'top-[5px]')} />
      <span className={cn(bar, 'top-[11px]', open && 'scale-x-0 opacity-0')} />
      <span className={cn(bar, open ? 'top-[11px] -rotate-45' : 'top-[17px]')} />
    </span>
  );
};

/**
 * A disclosure: one icon button that shows and hides the nav below `md`,
 * where the header has no room for it. The design's phone header is the logo
 * and a Call button; this is the one icon added so the other pages stay
 * reachable. It lists the pages alone: on a phone the audit CTA is the sticky
 * bar's Get audit, so the menu does not repeat it. The current page's label
 * sits over the same ring glow as the wide nav's; a phone has no hover, so
 * nothing else lights. Escape closes it and puts focus back on the button;
 * following a link closes it.
 */
export const MobileMenu = ({ navItems }: MobileMenuProps) => {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const close = (): void => setOpen(false);

  // Escape works wherever focus is while the menu is open, not only inside it.
  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const closeOnEscape = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    globalThis.addEventListener('keydown', closeOnEscape);

    return () => globalThis.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="inline-flex size-11 items-center justify-center rounded-md text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        <MenuIcon open={open} />
        <span className="sr-only">Menu</span>
      </button>
      {open ? (
        <nav
          id={panelId}
          aria-label="Main menu"
          // The header's hairline sits above the panel; the same hairline closes it below, and `shadow-menu`
          // (globals.css) lets the band fall on the page beneath without climbing up or out to the sides.
          className="bg-ink animate-menu-in border-ink-line shadow-menu absolute inset-x-0 top-full z-40 border-b text-white"
        >
          <ul className="flex flex-col px-5 py-3">
            {navItems.map(({ label, href }) => {
              const active = isActivePath(pathname, href);

              return (
                <li key={href}>
                  <AnyLink
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    onClick={close}
                    className="relative isolate flex min-h-12 items-center text-lg font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                  >
                    {/* The glow is the label's, not the row's, so it sits behind the word rather than across the panel. */}
                    <span
                      className={cn(
                        'relative',
                        active && 'before:nav-glow before:absolute before:-inset-x-7 before:-inset-y-2.5 before:-z-10'
                      )}
                    >
                      {label}
                    </span>
                  </AnyLink>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
};
