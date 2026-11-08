import Image from 'next/image';
import Link from 'next/link';

import { Phone } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { toTelHref } from '@/lib/phone';

import { MobileMenu } from './mobile-menu';

export interface NavLink {
  label: string;
  href: string;
}

interface SiteHeaderProps {
  navItems: NavLink[];
  cta: NavLink;
  phone: string;
}

/**
 * The navy band at the top of every page. On a phone: the logo, a filled
 * Call button and the menu. From `md` up: the logo, the main nav, the number
 * in an outlined button and the audit CTA, wrapping onto a second row where
 * they do not fit on one.
 */
export const SiteHeader = ({ navItems, cta, phone }: SiteHeaderProps) => (
  // Pinned to the top so the page scrolls behind it; above the content and the action bar, below the skip link.
  // The letterhead rule (`border-t`): 3px of the accent across the very top of the page, as the chosen boards draw it.
  // The frosted strip (`after:`) hangs 1rem below the hairline: content scrolling behind shows through it blurred, a
  // hint that the page continues above. It is positioned against the sticky header, takes no clicks, and the open
  // phone menu, a sibling at the same `top-full` with its own z-index, paints over it.
  <header className="bg-ink border-ink-line border-t-accent after:bg-ink/10 sticky top-0 z-40 border-t-[3px] border-b text-white after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:mt-px after:h-4 after:backdrop-blur-xs">
    {/* One row on a phone, where the name gives way before anything wraps; from md up the row may wrap, as the tablet board does. */}
    <Container className="flex flex-nowrap items-center justify-between gap-x-3 gap-y-4 py-3.5 md:flex-wrap md:gap-x-8 md:py-4">
      <Link
        href="/"
        aria-label="Brave New Org home"
        className="font-display md:text-22 flex min-w-0 items-center gap-2.5 text-lg font-extrabold text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:gap-3"
      >
        <Image
          src="/imgs/bno.png"
          alt=""
          width={44}
          height={44}
          priority
          className="size-9 rounded-full border border-white md:size-11"
        />
        <span className="truncate">Brave New Org</span>
      </Link>
      <nav aria-label="Main" className="hidden md:block">
        <ul className="flex flex-wrap items-center gap-7">
          {navItems.map(({ label, href }) => (
            <li key={href}>
              <Link
                href={href}
                className="decoration-ink-line font-medium text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex shrink-0 items-center gap-2 md:gap-3">
        {/* Filled and labelled "Call" on a phone; outlined with the number from md up. Both read "Call (919) 555-0100". */}
        <Button
          href={toTelHref(phone)}
          variant="on-ink"
          size="sm"
          className="bg-accent hover:bg-accent-deep md:border-ink-line md:text-15 border-transparent px-3.5 text-sm md:bg-transparent md:px-4 md:hover:bg-white/10"
        >
          <Phone aria-hidden="true" size={16} />
          <span className="md:sr-only">Call</span> <span className="sr-only md:not-sr-only">{phone}</span>
        </Button>
        <Button href={cta.href} size="sm" className="hidden whitespace-nowrap md:inline-flex">
          {cta.label}
        </Button>
        <MobileMenu navItems={navItems} cta={cta} />
      </div>
    </Container>
  </header>
);
