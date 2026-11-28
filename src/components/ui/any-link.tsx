/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import Link from 'next/link';

import { ArrowUpRight } from 'lucide-react';
import type { AnchorHTMLAttributes } from 'react';

import { isOutsideLink } from '@/lib/outside-link';
import { cn } from '@/lib/utils';

/** The arrow in running text: sized in em, so it follows whatever text carries it. */
const TEXT_ARROW = 'ml-[0.15em] inline size-[0.9em] align-[-0.08em]';

interface OutsideLinkMarkProps {
  /** The arrow's size and spacing for the place it stands, over the running-text default. */
  arrowClassName?: string;
}

/**
 * What closes every outside link: the words a screen reader hears, then the
 * up-right arrow. The arrow's box draws the bubble from `data-tip` under the
 * pointer and on keyboard focus (`outside-tip`, `globals.css`), and the box
 * is hidden from a screen reader, so the message is heard once. `word-joined`
 * keeps the arrow on the line of the link's last word.
 */
const OutsideLinkMark = ({ arrowClassName }: OutsideLinkMarkProps) => (
  <>
    <span className="sr-only"> (opens in a new tab)</span>
    <span aria-hidden="true" data-tip="Opens in a new tab" className="word-joined outside-tip">
      <ArrowUpRight aria-hidden="true" className={cn(TEXT_ARROW, arrowClassName)} />
    </span>
  </>
);

type AnyLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'rel' | 'target'> &
  OutsideLinkMarkProps & {
    href: string;
    /** Ask search engines not to follow the link. */
    nofollow?: boolean;
  };

/**
 * A link to any address an owner can enter. An outside link (`isOutsideLink`)
 * opens in a new tab and ends in the up-right arrow, whatever the editor
 * chose; a site path goes through the router; a phone number, an email
 * address, an anchor and a full address that names this site are plain
 * links in this tab. No link opens a new tab any other way.
 *
 * An outside link's `rel` is `noopener`, which keeps the other site's script
 * off the tab it was opened from, and nothing more: the referrer is sent, an
 * owner decision (2026-11-21). The lint rule for `target="_blank"` reads the
 * `rel` as written, so it is spelled out in full on the element, and both
 * come after the caller's attributes, which cannot replace them.
 *
 * Inside a flex container the caller keeps its words in one box, as for any
 * link there; the hidden words and the arrow follow as the link's last
 * children.
 */
export const AnyLink = ({ href, nofollow = false, arrowClassName, children, ...rest }: AnyLinkProps) => {
  if (isOutsideLink(href)) {
    return (
      <a {...rest} href={href} target="_blank" rel={nofollow ? 'noopener nofollow' : 'noopener'}>
        {children}
        <OutsideLinkMark arrowClassName={arrowClassName} />
      </a>
    );
  }

  // Stated after the caller's attributes, like the outside link's: no link to this site opens a new tab.
  const inThisTab = { href, rel: nofollow ? 'nofollow' : undefined, target: undefined };

  return href.startsWith('/') ? (
    <Link {...rest} {...inThisTab}>
      {children}
    </Link>
  ) : (
    <a {...rest} {...inThisTab}>
      {children}
    </a>
  );
};
