/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Fragment } from 'react';

import Link from 'next/link';

import { Phone } from 'lucide-react';

import { AnyLink } from '@/components/ui/any-link';
import { Container } from '@/components/ui/container';
import { PhoneLink } from '@/components/ui/phone-link';
import { townPath } from '@/lib/routes';

import { ConsentSettingsButton } from './consent-settings-button';
import type { NavLink } from './site-header';

interface FooterTown {
  name: string;
  slug: string;
}

interface SiteFooterProps {
  links: NavLink[];
  externalLinks: NavLink[];
  towns: FooterTown[];
  /** The company line, e.g. "Brave New Org, LLC · Licensed and insured". */
  legal: string;
  phone: string;
  email: string;
  locality: string;
  region: string;
  /** The town's Google Maps address; every mention of the town links there when set. */
  mapsUrl?: string | null;
  /** A few words after the large number, e.g. "Call or text." */
  contactNote?: string | null;
  /** Analytics asks for consent, so the company links close with the control that changes the answer. */
  cookieSettings?: boolean;
}

// Underlined in the hairline colour so a link reads as one inside a sentence.
const LINK =
  'text-ink decoration-line focus-visible:outline-accent underline underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2';

const COLUMN_HEADING = 'text-ink text-sm font-bold md:text-base';

/** The design lists the towns with commas alone, which also keeps the line to one row on a desktop. */
const separator = (index: number): string => (index === 0 ? '' : ', ');

interface PlaceProps {
  locality: string;
  region: string;
  mapsUrl?: string | null;
}

/** "Wake Forest, NC", linked to the map once the owner has set one. */
const Place = ({ locality, region, mapsUrl }: PlaceProps) =>
  mapsUrl ? (
    <AnyLink href={mapsUrl} className={LINK}>
      {locality}, {region}
    </AnyLink>
  ) : (
    <>
      {locality}, {region}
    </>
  );

/**
 * The chosen boards' light close: the paper band under a hairline, led by the
 * phone number set large, then the company, the service area and the company
 * links, stacked on a phone and in three columns from md up. The bottom
 * padding clears the action bar below `lg`.
 */
export const SiteFooter = ({
  links,
  externalLinks,
  towns,
  legal,
  phone,
  email,
  locality,
  region,
  mapsUrl,
  contactNote,
  cookieSettings = false,
}: SiteFooterProps) => (
  <footer className="text-13 text-muted bg-paper border-line md:text-15 mt-7 border-t pt-7 pb-28 md:mt-16 md:pt-10 lg:pb-12 print:hidden">
    <Container className="flex flex-col gap-5 md:gap-8">
      <div className="border-line flex flex-col gap-1 border-b pb-4.5 md:flex-row md:flex-wrap md:items-baseline md:gap-x-8 md:gap-y-3 md:pb-8">
        {/* One inline box, so the flex layout keeps the space between the icon and the number. */}
        <PhoneLink
          phone={phone}
          className="font-display text-ink text-28 md:text-44 focus-visible:outline-accent inline-flex items-center gap-2.5 font-extrabold tracking-[-0.02em] focus-visible:outline-2 focus-visible:outline-offset-4 md:gap-3.5"
        >
          <Phone aria-hidden="true" size={22} className="text-orange-deep md:size-7.5" />
          <span>{phone}</span>
        </PhoneLink>
        <p className="md:text-17 text-sm">
          {contactNote ? `${contactNote} ` : null}
          <Place locality={locality} region={region} mapsUrl={mapsUrl} />.
        </p>
      </div>
      <div className="flex flex-col gap-4 md:grid md:grid-cols-[repeat(auto-fit,minmax(240px,1fr))] md:gap-8">
        <div className="flex flex-col gap-1 md:gap-1.5">
          <p className={COLUMN_HEADING}>{legal}</p>
          <p>
            <Place locality={locality} region={region} mapsUrl={mapsUrl} />
          </p>
          <p>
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
                {separator(index)}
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
            {/* Two lists in the admin, one here: where a link opens is read from its address (`AnyLink`). */}
            {[...links, ...externalLinks].map(({ label, href }) => (
              <li key={`${label} ${href}`}>
                <AnyLink href={href} className={LINK}>
                  {label}
                </AnyLink>
              </li>
            ))}
            {cookieSettings ? (
              <li>
                <ConsentSettingsButton className={LINK} />
              </li>
            ) : null}
          </ul>
        </nav>
      </div>
    </Container>
  </footer>
);
