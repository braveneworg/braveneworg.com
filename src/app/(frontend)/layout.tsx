import '../globals.css';

import { IBM_Plex_Sans, Manrope } from 'next/font/google';
import { draftMode } from 'next/headers';

import type { Metadata } from 'next';

import { MobileActionBar } from '@/components/layout/mobile-action-bar';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { SkipLink } from '@/components/layout/skip-link';
import { PreviewBar } from '@/components/live-preview/preview-bar';
import { RefreshRouteOnSave } from '@/components/live-preview/refresh-route-on-save';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { cn } from '@/lib/utils';

// Every page renders per request so the CSP nonce reaches its scripts, and
// Cache Components' Partial Prerendering cannot carry a nonce in a static
// shell. `false` lets this root layout block on its reads instead of
// prerendering a shell (see `instant.md` and `content-security-policy.md` in
// node_modules/next/dist/docs). Content stays fast: the repositories cache it.
export const instant = false;

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
  adjustFontFallback: true,
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-sans',
  display: 'swap',
  adjustFontFallback: true,
});

export const metadata: Metadata = {
  title: 'Brave New Org',
  description: 'Brave New Org builds fast, mobile-first websites for local service businesses in the Triangle.',
};

export default async function FrontendLayout({ children }: LayoutProps<'/'>) {
  const [header, footer, settings, towns, { isEnabled: draft }] = await Promise.all([
    GlobalsRepository.header(),
    GlobalsRepository.footer(),
    GlobalsRepository.siteSettings(),
    TownsRepository.list(),
    draftMode(),
  ]);
  const links = (items: { link: { label: string; href: string } }[] | null | undefined) =>
    (items ?? []).map(({ link }) => link);

  return (
    <html lang="en" className={cn('h-full antialiased', manrope.variable, ibmPlexSans.variable)}>
      <body className="font-text text-ink flex min-h-full flex-col bg-white">
        <SkipLink />
        {draft ? (
          <>
            <PreviewBar />
            <RefreshRouteOnSave serverURL={process.env.NEXT_PUBLIC_SERVER_URL ?? ''} />
          </>
        ) : null}
        <SiteHeader navItems={links(header.navItems)} cta={header.cta} phone={settings.phone} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter
          links={links(footer.links)}
          externalLinks={links(footer.externalLinks)}
          towns={towns.map(({ name, slug }) => ({ name, slug }))}
          businessName={settings.businessName}
          legal={footer.legal ?? settings.businessName}
          phone={settings.phone}
          email={settings.email}
          locality={settings.locality}
          region={settings.region}
        />
        <MobileActionBar phone={settings.phone} />
      </body>
    </html>
  );
}
