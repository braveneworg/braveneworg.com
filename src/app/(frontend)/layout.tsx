/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import '../globals.css';

import { IBM_Plex_Sans, Manrope } from 'next/font/google';
import { draftMode } from 'next/headers';

import type { Metadata } from 'next';

import { Analytics } from '@/components/analytics';
import { AuditsFullIntercept } from '@/components/layout/audits-full-intercept';
import { MobileActionBar } from '@/components/layout/mobile-action-bar';
import { OutsideLinkTips } from '@/components/layout/outside-link-tips';
import { PageEnd, WaitForPageEnd } from '@/components/layout/page-end';
import { SiteFooter } from '@/components/layout/site-footer';
import { SiteHeader } from '@/components/layout/site-header';
import { SkipLink } from '@/components/layout/skip-link';
import { PreviewBar } from '@/components/live-preview/preview-bar';
import { RefreshRouteOnSave } from '@/components/live-preview/refresh-route-on-save';
import { JsonLd } from '@/components/seo/json-ld';
import { googleAnalyticsId } from '@/lib/google-analytics';
import { getNonce } from '@/lib/nonce';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { siteRobots } from '@/lib/seo/indexing';
import { professionalService } from '@/lib/seo/json-ld';
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from '@/lib/seo/metadata';
import { AuditCapacityService } from '@/lib/services/AuditCapacityService';
import { turnstileSiteKey } from '@/lib/turnstile';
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

const siteUrl = absoluteUrl('/');

export const metadata: Metadata = {
  // Absolute OG and canonical URLs resolve against the configured server URL.
  ...(URL.canParse(siteUrl) ? { metadataBase: new URL(siteUrl) } : {}),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  // No canonical here: the pages below would inherit it, and the 404, the pay
  // page and the login challenge would each name the home page as the
  // original. Every indexable page states its own (`buildMetadata`).
  // The card is `opengraph-image.png` beside this file: Next adds it to this
  // `openGraph`. A page that states its own replaces this one whole, so it
  // carries the card on with `parentCard` (`src/lib/seo/metadata.ts`).
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: siteUrl,
  },
  // The site's one indexing switch decides: `noindex, nofollow` until the owner opens the site to search engines.
  robots: siteRobots(),
};

export default async function FrontendLayout({ children }: LayoutProps<'/'>) {
  const [header, footer, settings, prices, towns, { isEnabled: draft }, nonce, auditsFull] = await Promise.all([
    GlobalsRepository.header(),
    GlobalsRepository.footer(),
    GlobalsRepository.siteSettings(),
    GlobalsRepository.pricing(),
    TownsRepository.list(),
    draftMode(),
    getNonce(),
    AuditCapacityService.full(),
  ]);
  const links = (items: { link: { label: string; href: string } }[] | null | undefined) =>
    (items ?? []).map(({ link }) => link);

  return (
    // Scroll padding keeps a focused field or an anchor target clear of the sticky header with the frosted strip
    // below it and, below `lg`, of the fixed action bar (WCAG 2.2, 2.4.11). While the consent banner is on the
    // page the padding grows by its height: it sits on top of the action bar, and in the corner from `lg` up.
    <html
      lang="en"
      className={cn(
        'h-full scroll-pt-24 scroll-pb-28 antialiased lg:scroll-pb-0',
        'has-[[data-consent-banner]]:scroll-pb-72 lg:has-[[data-consent-banner]]:scroll-pb-60',
        manrope.variable,
        ibmPlexSans.variable
      )}
    >
      {/* The design's root type: 16px/1.5 on a phone, 17px/1.55 from md up. */}
      <body className="font-text text-ink md:text-17 flex min-h-full flex-col bg-white text-base leading-normal md:leading-[1.55]">
        {/* The styles are in the page, so the first paint waits for the page's last element instead. */}
        <WaitForPageEnd />
        <JsonLd data={professionalService(settings, towns, prices)} nonce={nonce} />
        <SkipLink />
        {/* Straight after the skip link, so the consent question is the next stop for a keyboard user. */}
        <Analytics nonce={nonce} />
        {draft ? (
          <>
            <PreviewBar />
            <RefreshRouteOnSave serverURL={process.env.NEXT_PUBLIC_SERVER_URL ?? ''} />
          </>
        ) : null}
        <SiteHeader navItems={links(header.navItems)} cta={header.cta} phone={settings.phone} />
        <main className="flex-1">{children}</main>
        <SiteFooter
          links={links(footer.links)}
          externalLinks={links(footer.externalLinks)}
          towns={towns.map(({ name, slug }) => ({ name, slug }))}
          legal={footer.legal ?? settings.businessName}
          phone={settings.phone}
          email={settings.email}
          locality={settings.locality}
          region={settings.region}
          mapsUrl={settings.mapsUrl}
          contactNote={footer.contactNote}
          cookieSettings={googleAnalyticsId() !== undefined}
        />
        <MobileActionBar phone={settings.phone} />
        {/* Every outside link shows its "Opens in a new tab" bubble by CSS. This is the one script behind them all:
            Escape hides the open bubble, and one that would leave the screen is turned to where it fits. */}
        <OutsideLinkTips />
        {/* Only while every audit slot is held: links to the audit page then open the waitlist instead. A layout
            is not rendered again on a client navigation, so an open tab keeps the answer it loaded with; the audit
            page and the form's action each ask for themselves. */}
        {auditsFull ? (
          <AuditsFullIntercept
            heading={auditsFull.heading}
            message={auditsFull.message}
            turnstileSiteKey={turnstileSiteKey()}
            nonce={nonce}
          />
        ) : null}
        <PageEnd />
      </body>
    </html>
  );
}
