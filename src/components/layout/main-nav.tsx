/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';

import { usePathname } from 'next/navigation';

import { AnyLink } from '@/components/ui/any-link';
import { isActivePath } from '@/lib/active-path';
import { cn } from '@/lib/utils';

import type { NavLink } from './site-header';

interface MainNavProps {
  navItems: NavLink[];
}

/** Where a link's item sits inside the nav, in CSS pixels. */
interface GlowBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The box, handed to the glow as custom properties its utilities read. */
interface GlowStyle extends CSSProperties {
  '--glow-x': string;
  '--glow-y': string;
  '--glow-w': string;
  '--glow-h': string;
}

const toGlowStyle = ({ x, y, width, height }: GlowBox): GlowStyle => ({
  '--glow-x': `${x}px`,
  '--glow-y': `${y}px`,
  '--glow-w': `${width}px`,
  '--glow-h': `${height}px`,
});

// The nav is the items' offset parent, so these are relative to it.
const measure = ({ offsetLeft, offsetTop, offsetWidth, offsetHeight }: HTMLElement): GlowBox => ({
  x: offsetLeft,
  y: offsetTop,
  width: offsetWidth,
  height: offsetHeight,
});

const boxKey = ({ x, y, width, height }: GlowBox): string => `${x} ${y} ${width} ${height}`;

/*
 * The glow: the hero's accent glow and signal rings in miniature (`nav-glow`,
 * globals.css), drawn on a pseudo-element 24px wider and 14px taller than the
 * link on every side. The element itself is the link's box, moved and resized
 * by the custom properties; translate, size and opacity ease with a quick
 * start and a soft landing. `starting:` fades a fresh element in.
 */
const GLOW =
  'pointer-events-none absolute top-0 left-0 -z-10 h-(--glow-h) w-(--glow-w) translate-x-(--glow-x) translate-y-(--glow-y) transition-[translate,width,height,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] before:nav-glow before:absolute before:-inset-x-6 before:-inset-y-3.5 starting:opacity-0';

/* The same glow, drawn by the current page's own item until the moving one takes over. */
const STATIC_GLOW = 'before:nav-glow before:absolute before:-inset-x-6 before:-inset-y-3.5 before:-z-10';

/**
 * The main nav, from `md` up. The current page's link sits over a ring glow;
 * under a pointer (or keyboard focus) the glow slides to the link in question
 * and slides back when the pointer leaves. On a page outside the nav, such as
 * the audit page, it fades in under the pointer and out again. The server
 * HTML lights the current page without any script; once that item has been
 * measured, one moving element takes over.
 *
 * The first measuring is the browser's to start: a `ResizeObserver` reports
 * the item after the page's own layout. Reading the item's box as the nav
 * mounts made the browser lay the whole page out in the middle of hydration,
 * which on a slow phone comes before the first frame (a forced reflow of
 * 30 ms on PageSpeed Insights), and on a phone the nav is not even shown.
 * There the observer still reports, an empty box, and the glow stands hidden
 * in it with the nav.
 */
export const MainNav = ({ navItems }: MainNavProps) => {
  const pathname = usePathname();
  const itemRefs = useRef(new Map<string, HTMLLIElement>());
  const wasLit = useRef(false);
  const hydrated = useRef(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [box, setBox] = useState<GlowBox | null>(null);
  const [appearance, setAppearance] = useState(0);

  const activeHref = navItems.find(({ href }) => isActivePath(pathname, href))?.href ?? null;
  const target = hovered ?? activeHref;
  // The moving glow takes over once it has a box to stand in. A page outside the nav lights no item, so there
  // it waits, faded out, from the moment the nav has mounted.
  const moving = box !== null || (mounted && activeHref === null);

  useLayoutEffect(() => setMounted(true), []);

  // Place the glow under its target, and again when the item's size changes
  // (the web fonts arriving) or the viewport does (the header wraps on a tablet).
  // The observer's first report places it on the page as it loads; a target
  // that changes later (the pointer, the keyboard, another page) is read at
  // once, when the page is already laid out.
  useLayoutEffect(() => {
    const item = target === null ? undefined : itemRefs.current.get(target);

    if (!item) {
      return undefined;
    }

    const place = (): void => {
      const next = measure(item);
      setBox((previous) => (previous !== null && boxKey(previous) === boxKey(next) ? previous : next));
    };

    if (hydrated.current) {
      place();
    }

    const observer = new ResizeObserver(place);
    observer.observe(item);
    globalThis.addEventListener('resize', place);

    return () => {
      observer.disconnect();
      globalThis.removeEventListener('resize', place);
    };
  }, [target]);

  // A glow that lights up after fading out is a new element, so it fades in where it is instead of sliding there.
  useLayoutEffect(() => {
    const lit = target !== null;

    if (lit && !wasLit.current) {
      setAppearance((count) => count + 1);
    }

    wasLit.current = lit;
  }, [target]);

  // Declared after the effect that places the glow, so that effect's first run finds this still unset.
  useLayoutEffect(() => {
    hydrated.current = true;
  }, []);

  const leave = (href: string): void => setHovered((current) => (current === href ? null : current));

  return (
    <nav aria-label="Main" className="relative isolate hidden md:block">
      {/* The boards' gap is 28px. At 768, the first width that shows the nav, six items at that gap are 6px too
          wide to stand beside the logo, and the header grew a third row. Below 800 the gap is 24px. */}
      <ul className="flex flex-wrap items-center gap-6 min-[800px]:gap-7" onPointerLeave={() => setHovered(null)}>
        {navItems.map(({ label, href }) => {
          const active = href === activeHref;

          return (
            <li
              key={href}
              ref={(item) => {
                itemRefs.current.set(href, item as HTMLLIElement);
              }}
              className={cn(active && !moving && STATIC_GLOW)}
            >
              <AnyLink
                href={href}
                aria-current={active ? 'page' : undefined}
                onPointerEnter={() => setHovered(href)}
                onFocus={() => setHovered(href)}
                onBlur={() => leave(href)}
                className="font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                {label}
              </AnyLink>
            </li>
          );
        })}
      </ul>
      {moving ? (
        <span
          key={appearance}
          data-nav-glow=""
          aria-hidden="true"
          style={box ? toGlowStyle(box) : undefined}
          className={cn(GLOW, target === null && 'opacity-0')}
        />
      ) : null}
    </nav>
  );
};
