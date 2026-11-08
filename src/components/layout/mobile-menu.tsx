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
 * A disclosure: one icon button that shows and hides the nav below `md`,
 * where the header has no room for it. The design's phone header is the logo
 * and a Call button; this is the one icon added so the other pages stay
 * reachable. Escape closes it and puts focus back on the button; following a
 * link closes it.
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
    <div className="md:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="inline-flex size-11 items-center justify-center rounded-md text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        {open ? <X aria-hidden="true" size={24} /> : <Menu aria-hidden="true" size={24} />}
        <span className="sr-only">Menu</span>
      </button>
      {open ? (
        <nav
          id={panelId}
          aria-label="Main menu"
          // The header's own hairline sits above the panel, so it carries none of its own.
          className="bg-ink absolute inset-x-0 top-full z-40 text-white shadow-lg"
        >
          <ul className="flex flex-col px-5 py-2">
            {navItems.map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={close}
                  className="flex min-h-12 items-center text-lg font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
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
