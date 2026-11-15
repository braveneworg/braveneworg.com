import Link from 'next/link';

import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * Owner rule (2026-11-15): a heading that is a link is blue, and underlined
 * only under the pointer. The blue is the accent, 5.7:1 on white and 5.3:1 on
 * the paper band (WCAG 2.1 AA asks 4.5:1 of text, 3:1 of an icon); the deeper
 * accent under the pointer is 7.9:1 and 7.4:1. Keyboard focus draws the outline.
 */
export const HEADING_LINK =
  'text-accent hover:text-accent-deep focus-visible:outline-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4';

/**
 * The arrow that closes a heading link, sized in em to follow whichever
 * heading carries it. `word-joined` (`globals.css`) keeps it on the line of
 * the heading's last word, so it never wraps alone.
 */
export const HeadingLinkArrow = () => (
  <span className="word-joined">
    <ArrowRight aria-hidden="true" strokeWidth={2.5} className="ml-[0.3em] inline size-[0.8em] align-[-0.06em]" />
  </span>
);

interface HeadingLinkProps {
  href: string;
  /** Extra classes for the place the heading stands. */
  className?: string;
  children: ReactNode;
}

/** The link inside a heading that goes somewhere: the heading's words, then the arrow. */
export const HeadingLink = ({ href, className, children }: HeadingLinkProps) => (
  <Link href={href} className={cn(HEADING_LINK, className)}>
    {children}
    <HeadingLinkArrow />
  </Link>
);
