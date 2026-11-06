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
  businessName: string;
  legal: string;
  phone: string;
  email: string;
  locality: string;
  region: string;
}

const LINK = 'text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-white';

export const SiteFooter = ({
  links,
  externalLinks,
  towns,
  businessName,
  legal,
  phone,
  email,
  locality,
  region,
}: SiteFooterProps) => (
  // Bottom padding clears the fixed mobile action bar below `md`.
  <footer className="bg-ink pt-12 pb-28 text-white md:pb-12">
    <Container className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-2">
        <p className="font-display text-lg font-extrabold">{businessName}</p>
        <p>
          {locality}, {region}
        </p>
        <PhoneLink phone={phone} className={LINK} />
        <a href={`mailto:${email}`} className={LINK}>
          {email}
        </a>
      </div>
      <nav aria-label="Footer">
        <ul className="flex flex-col gap-2">
          {links.map(({ label, href }) => (
            <li key={href}>
              <Link href={href} className={LINK}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div>
        <p className="font-display font-bold">Towns we serve</p>
        <ul className="mt-2 flex flex-col gap-2">
          {towns.map(({ name, slug }) => (
            <li key={slug}>
              <Link href={townPath(slug)} className={LINK}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <ul className="flex flex-col gap-2">
        {externalLinks.map(({ label, href }) => (
          <li key={href}>
            <a href={href} className={LINK}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </Container>
    <Container className="mt-10 border-t border-white/20 pt-6 text-sm">
      <p>© {legal}</p>
    </Container>
  </footer>
);
