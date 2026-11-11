'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { isActivePath } from '@/lib/active-path';
import { cn } from '@/lib/utils';

/*
 * The nav's ring glow (`nav-glow`, globals.css) on a pseudo-element 24px
 * beyond the mark on every side, so the rings are concentric with the round
 * mark; it fades with the nav glow's easing. The box is positioned and
 * isolated so the pseudo-element paints under the mark and nowhere else.
 * The box is also what pulls the mark into the row: 48px on a phone and 60px
 * from md, the negative margins keep the row, and so the header, at its board
 * height, with the mark standing 4px and 10px proud of it.
 */
const GLOW =
  'relative isolate -my-0.5 shrink-0 before:nav-glow before:absolute before:-inset-6 before:-z-10 before:transition-opacity before:duration-300 before:ease-[cubic-bezier(0.32,0.72,0,1)] md:-my-2.5';

/* Lit at rest on the home page; lit under the pointer, or keyboard focus, on the link anywhere else. */
const LIT = 'before:opacity-100';
const ON_HOVER = 'before:opacity-0 group-hover:before:opacity-100 group-focus-visible:before:opacity-100';

/**
 * The logo mark and the name, linked home. The home page is outside the nav,
 * so the nav shows no glow there; instead the ring glow rests behind the
 * mark. On every other page it appears behind the mark while the pointer or
 * keyboard focus is on the link. The server HTML lights it without any script.
 */
export const BrandLink = () => {
  const home = isActivePath(usePathname(), '/');

  return (
    <Link
      href="/"
      aria-label="Brave New Org home"
      aria-current={home ? 'page' : undefined}
      className="group font-display md:text-22 flex min-w-0 items-center gap-2.5 text-lg font-extrabold text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:gap-3"
    >
      <span className={cn(GLOW, home ? LIT : ON_HOVER)}>
        {/* The mark carries its own round ink ground and border ring. Next serves an `.svg` src as-is, outside the optimiser. */}
        <Image src="/imgs/bno.svg" alt="" width={60} height={60} priority className="block size-12 md:size-15" />
      </span>
      <span className="block truncate">Brave New Org</span>
    </Link>
  );
};
