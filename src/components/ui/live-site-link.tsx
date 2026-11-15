import { ArrowUpRight, Globe } from 'lucide-react';

import { cn } from '@/lib/utils';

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

/**
 * The live site link: from a phone or desktop screenshot to the site it pictures. It
 * shows the bare address, opens in a new tab so this page stays open behind
 * it, and says both to a screen reader. Search engines are asked not to
 * follow it (`nofollow`): an owner request while a pictured site is a staging
 * site, to be lifted when that changes.
 */
export function LiveSiteLink({ website, globe = false, className }: LiveSiteLinkProps) {
  const hostname = hostnameOf(website);

  if (!website || !hostname) {
    return null;
  }

  return (
    <a
      href={website}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={cn(
        'text-15 inline-flex min-h-6 items-center gap-1 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4',
        className
      )}
    >
      {globe ? <Globe aria-hidden="true" size={16} className="shrink-0" /> : null}
      {/* One inline box, so the flex layout keeps the spaces around the screen-reader text. */}
      <span>
        <span className="sr-only">Visit </span>
        {hostname}
        <span className="sr-only"> (opens in a new tab)</span>
      </span>
      <ArrowUpRight aria-hidden="true" size={16} className="shrink-0" />
    </a>
  );
}
