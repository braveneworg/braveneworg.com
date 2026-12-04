/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Globe } from 'lucide-react';

import { cn } from '@/lib/utils';

import { AnyLink } from './any-link';

interface LiveSiteLinkProps {
  /** The pictured site's full address, starting with `https://`. Anything else renders nothing. */
  website?: string | null;
  /** Leads with a globe: for an address on a line of its own, away from the screenshot it would caption. */
  globe?: boolean;
  /** The colours for the band the link stands on. */
  className?: string;
}

const SECURE = 'https:';
const WWW = /^www\./;

/** The address as a visitor would say it: the host alone, without a leading `www.`. */
const hostnameOf = (website: string | null | undefined): string | null => {
  if (!website || !URL.canParse(website)) {
    return null;
  }

  const { protocol, hostname } = new URL(website);

  return protocol === SECURE ? hostname.replace(WWW, '') : null;
};

/** Whether the link is drawn for this address, for a caller that makes room for it. */
export const hasLiveSiteLink = (website: string | null | undefined): boolean => hostnameOf(website) !== null;

/**
 * The live site link: from a phone or desktop screenshot to the site it
 * pictures. An outside link that shows the bare address as its text, so it
 * opens in a new tab, ends in the up-right arrow and says both to a screen
 * reader, as every outside link does. Search engines are asked not to follow
 * it (`nofollow`): an owner request while a pictured site is a staging site,
 * to be lifted when that changes.
 */
export function LiveSiteLink({ website, globe = false, className }: LiveSiteLinkProps) {
  const hostname = hostnameOf(website);

  if (!website || !hostname) {
    return null;
  }

  return (
    <AnyLink
      href={website}
      nofollow
      // The arrow of a caption: 16px beside the 15px address, spaced by the link's own gap.
      arrowClassName="ml-0 size-4 align-middle"
      className={cn(
        'text-15 inline-flex min-h-6 items-center gap-1 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4',
        className
      )}
    >
      {globe ? <Globe aria-hidden="true" size={16} className="shrink-0" /> : null}
      {/* One inline box, so the flex layout keeps the space after the screen-reader text. */}
      <span>
        <span className="sr-only">Visit </span>
        {hostname}
      </span>
    </AnyLink>
  );
}
