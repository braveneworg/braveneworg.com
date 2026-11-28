/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

import { isOutsideLink } from '@/lib/outside-link';
import { cn } from '@/lib/utils';

import { AnyLink } from './any-link';

/**
 * Owner rule (2026-11-15): a heading that is a link is blue, and underlined
 * only under the pointer. The blue is the accent, 5.7:1 on white and 5.3:1 on
 * the paper band (WCAG 2.1 AA asks 4.5:1 of text, 3:1 of an icon); the deeper
 * accent under the pointer is 7.9:1 and 7.4:1. Keyboard focus draws the outline.
 */
const HEADING_LINK =
  'text-accent hover:text-accent-deep focus-visible:outline-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4';

/** An arrow in a heading: sized in em to follow whichever heading carries it, and drawn a little heavier. */
const HEADING_ARROW = 'ml-[0.3em] inline size-[0.8em] align-[-0.06em] stroke-[2.5]';

/**
 * The arrow that closes a heading link to a page of this site. `word-joined`
 * (`globals.css`) keeps it on the line of the heading's last word, so it
 * never wraps alone.
 */
const HeadingLinkArrow = () => (
  <span className="word-joined">
    <ArrowRight aria-hidden="true" className={HEADING_ARROW} />
  </span>
);

interface HeadingLinkProps {
  href: string;
  /** Extra classes for the place the heading stands. */
  className?: string;
  children: ReactNode;
}

/**
 * The link inside a heading that goes somewhere: the heading's words, then
 * one arrow. To a page of this site it is the right arrow. A heading that is
 * an outside link ends in the up-right arrow every outside link carries, in
 * its place and at its size: no link shows two arrows.
 */
export const HeadingLink = ({ href, className, children }: HeadingLinkProps) => (
  <AnyLink href={href} className={cn(HEADING_LINK, className)} arrowClassName={HEADING_ARROW}>
    {children}
    {isOutsideLink(href) ? null : <HeadingLinkArrow />}
  </AnyLink>
);
