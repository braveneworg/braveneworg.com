'use client';

import { useEffect, useId, useRef, useState } from 'react';

import Link from 'next/link';

import { Menu, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type { NavLink } from './site-header';

interface MobileMenuProps {
  navItems: NavLink[];
  cta: NavLink;
}

/**
 * A disclosure: one button that shows and hides the nav below `lg`. Escape
 * closes it and puts focus back on the button; following a link closes it.
 */
export const MobileMenu = ({ navItems, cta }: MobileMenuProps) => {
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
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="text-ink focus-visible:outline-accent inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md font-semibold focus-visible:outline-2"
      >
        {open ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
        Menu
      </button>
      {open ? (
        <nav
          id={panelId}
          aria-label="Main menu"
          className="border-line absolute inset-x-0 top-full z-40 border-b bg-white shadow-lg"
        >
          <ul className="flex flex-col px-5 py-2">
            {navItems.map(({ label, href }) => (
              <li key={href}>
                <Link href={href} onClick={close} className="text-ink flex min-h-12 items-center text-lg font-semibold">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="px-5 pb-5">
            <Button href={cta.href} onClick={close} className="w-full">
              {cta.label}
            </Button>
          </div>
        </nav>
      ) : null}
    </div>
  );
};
