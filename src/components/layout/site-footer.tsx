import { Fragment } from 'react';

import Link from 'next/link';

import { Container } from '@/components/ui/container';
import { PhoneLink } from '@/components/ui/phone-link';
import { townPath } from '@/lib/routes';

import type { NavLink } from './site-header';

interface FooterTown {
  name: string;
  slug: string;
}

interface SiteFooterProps {
  links: NavLink[];
  externalLinks: NavLink[];
  towns: FooterTown[];
  /** The company line, e.g. "Brave New Org LLC · Licensed and insured". */
  legal: string;
  phone: string;
  email: string;
  locality: string;
  region: string;
}

// Underlined in the hairline colour so a link reads as one inside a sentence.
const LINK =
  'text-ink decoration-line md:decoration-ink-line focus-visible:outline-accent underline underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 md:text-white md:focus-visible:outline-white';

const COLUMN_HEADING = 'hidden text-base font-bold text-white md:block';

/** The words between towns in a sentence: ", " between them, " and " before the last. */
const separator = (index: number, count: number): string => {
  if (index === 0) {
    return '';
  }

  return index === count - 1 ? ' and ' : ', ';
};

/**
 * On a phone, two quiet lines above the action bar, which the bottom padding
 * clears below `lg`. From `md` up, the design's navy band in three columns:
 * the company, the service area and the company links.
 */
export const SiteFooter = ({ links, externalLinks, towns, legal, phone, email, locality, region }: SiteFooterProps) => (
  <footer className="text-13 text-muted md:text-15 md:text-ink-soft md:bg-ink mt-7 bg-white pt-7 pb-28 md:mt-18 md:pt-10 lg:pb-12">
    <Container className="flex flex-col gap-1 md:grid md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:gap-8">
      <div className="flex flex-col gap-1 md:gap-1.5">
        <p>
          <span className="text-ink font-semibold md:text-base md:font-bold md:text-white">{legal}</span>
          <span className="md:hidden">
            {' '}
            · {locality}, {region}
          </span>
        </p>
        <p className="hidden md:block">
          {locality}, {region}
        </p>
        <p>
          <PhoneLink phone={phone} className={LINK} /> ·{' '}
          <a href={`mailto:${email}`} className={LINK}>
            {email}
          </a>
        </p>
      </div>
      <div className="flex flex-col gap-1 md:gap-1.5">
        <p className={COLUMN_HEADING}>Service area</p>
        <p>
          <span className="md:hidden">Serving </span>
          {towns.map(({ name, slug }, index) => (
            <Fragment key={slug}>
              {separator(index, towns.length)}
              <Link href={townPath(slug)} className={LINK}>
                {name}
              </Link>
            </Fragment>
          ))}
          <span className="md:hidden">.</span>
        </p>
      </div>
      <nav aria-label="Footer" className="flex flex-col gap-1 md:gap-1.5">
        <p className={COLUMN_HEADING}>Company</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
          {links.map(({ label, href }) => (
            <li key={href}>
              <Link href={href} className={LINK}>
                {label}
              </Link>
            </li>
          ))}
          {externalLinks.map(({ label, href }) => (
            <li key={href}>
              <a href={href} className={LINK}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </Container>
  </footer>
);
