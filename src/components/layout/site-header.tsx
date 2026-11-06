import Image from 'next/image';
import Link from 'next/link';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { PhoneLink } from '@/components/ui/phone-link';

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

export const SiteHeader = ({ navItems, cta, phone }: SiteHeaderProps) => (
  <header className="border-line relative border-b bg-white">
    <Container className="flex min-h-16 items-center gap-4">
      <Link
        href="/"
        aria-label="Brave New Org home"
        className="font-display text-ink focus-visible:outline-accent mr-auto flex items-center gap-3 text-lg font-extrabold focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <Image src="/imgs/bno.png" alt="" width={40} height={40} priority />
        <span className="hidden whitespace-nowrap sm:inline">Brave New Org</span>
      </Link>
      <nav aria-label="Main" className="hidden lg:block">
        <ul className="flex items-center gap-6">
          {navItems.map(({ label, href }) => (
            <li key={href}>
              <Link href={href} className="text-ink hover:text-accent font-semibold underline-offset-4 hover:underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <PhoneLink
        phone={phone}
        className="text-ink hover:text-accent font-semibold whitespace-nowrap underline-offset-4 hover:underline"
      >
        <span className="sr-only">Call </span>
        {phone}
      </PhoneLink>
      <Button href={cta.href} className="hidden whitespace-nowrap lg:inline-flex">
        {cta.label}
      </Button>
      <MobileMenu navItems={navItems} cta={cta} />
    </Container>
  </header>
);
