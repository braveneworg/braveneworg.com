/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { runInNewContext } from 'node:vm';

import { draftMode } from 'next/headers';

import { fireEvent, render, within } from '@testing-library/react';

import { AuditsFullIntercept } from '@/components/layout/audits-full-intercept';
import { getNonce } from '@/lib/nonce';
import { PLAN_PRICES } from '@/lib/price-tokens';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { siteRobots } from '@/lib/seo/indexing';
import { AuditCapacityService } from '@/lib/services/AuditCapacityService';
import { footerSeed } from '@/seed/footer';
import { headerSeed } from '@/seed/header';
import { siteSettingsSeed } from '@/seed/site-settings';

import FrontendLayout, { metadata } from './layout';

/** What the layout asked `next/font` for, one entry a font, kept from the import that asks. */
const fonts = vi.hoisted(() => ({ asked: [] as { preload?: boolean }[] }));

// Vitest hoists vi.mock above the import, so the fonts never hit the network. Each font answers with the
// family `next/font` would name it by.
vi.mock('next/font/google', () => {
  const font =
    (fontFamily: string) =>
    (options: { preload?: boolean }): { variable: string; style: { fontFamily: string } } => {
      fonts.asked.push(options);

      return { variable: '', style: { fontFamily } };
    };

  return { IBM_Plex_Sans: font("'IBM Plex Sans'"), Manrope: font("'Manrope'") };
});
vi.mock('next/headers', () => ({ draftMode: vi.fn() }));
vi.mock('@/lib/nonce', () => ({ getNonce: vi.fn() }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({
  GlobalsRepository: { header: vi.fn(), footer: vi.fn(), siteSettings: vi.fn(), pricing: vi.fn() },
}));
vi.mock('@/lib/repositories/TownsRepository', () => ({ TownsRepository: { list: vi.fn() } }));
vi.mock('@/lib/services/AuditCapacityService', () => ({ AuditCapacityService: { full: vi.fn() } }));
vi.mock('@/components/layout/audits-full-intercept', () => ({
  AuditsFullIntercept: vi.fn(() => <div data-testid="audits-full-intercept" />),
}));

const FULL = { heading: 'Audits are full right now', message: 'Every audit slot is taken. Leave your email.' };

/** The fonts a script asks the browser to load, on a screen every media query answers `wide` for. */
const fontLoads = (script: Element | null | undefined, wide: boolean): string[] => {
  const loads: string[] = [];

  runInNewContext(script?.innerHTML ?? '', {
    document: { fonts: { load: (font: string): number => loads.push(font) } },
    matchMedia: (): { matches: boolean } => ({ matches: wide }),
  });

  return loads;
};

const DESCRIPTION =
  'Brave New Org, LLC builds fast, mobile-first websites for local service businesses in the Triangle of NC and beyond.';

// The robots tag every page carries unless it answers for itself (the pay page, the login challenge) is the
// site's one switch, `SITE_INDEXABLE` (`src/lib/seo/indexing.ts`): `noindex, nofollow` while the site is closed
// to search engines, `index, follow` once the owner opens it.
describe('FrontendLayout metadata', () => {
  it('answers crawlers as the site’s indexing switch does', () => {
    expect(metadata.robots).toEqual(siteRobots());
  });

  // The legal name, not the header's brand, titles every page. A page with no title of its own says what the
  // business does and where, which is what a search result shows.
  it('titles every page with the legal name', () => {
    expect(metadata.title).toEqual({
      default: 'Brave New Org, LLC | Web design in the Triangle, NC',
      template: '%s | Brave New Org, LLC',
    });
  });

  it('describes the business under its legal name', () => {
    expect(metadata.description).toBe(DESCRIPTION);
  });

  // The structured data reads the same sentence from Site settings.
  it('describes the business as Site settings does', () => {
    expect(metadata.description).toBe(siteSettingsSeed.description);
  });

  // A canonical here would be inherited by every page without one of its own: the 404, the pay page and the login
  // challenge would each name the home page as the original. Every indexable page states its own.
  it('names no canonical URL for the pages below to inherit', () => {
    expect(metadata).not.toHaveProperty('alternates');
  });

  it('introduces a shared link as the business', () => {
    expect(metadata.openGraph).toMatchObject({
      type: 'website',
      siteName: 'Brave New Org, LLC',
      title: 'Brave New Org, LLC | Web design in the Triangle, NC',
      description: DESCRIPTION,
    });
  });

  // `opengraph-image.png` beside the layout is the card. Next adds the file
  // only where `openGraph.images` is absent, so an entry here would shut the
  // file out.
  it('leaves the card to the opengraph-image file', () => {
    expect(metadata.openGraph).not.toHaveProperty('images');
  });
});

describe('FrontendLayout', () => {
  beforeEach(() => {
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: false } as Awaited<ReturnType<typeof draftMode>>);
    vi.mocked(getNonce).mockResolvedValue(undefined);
    vi.mocked(GlobalsRepository.header).mockResolvedValue({ id: 'header', ...headerSeed });
    vi.mocked(GlobalsRepository.footer).mockResolvedValue({ id: 'footer', ...footerSeed });
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({ id: 'settings', ...siteSettingsSeed });
    vi.mocked(GlobalsRepository.pricing).mockResolvedValue({ id: 'pricing', ...PLAN_PRICES });
    vi.mocked(TownsRepository.list).mockResolvedValue([]);
    // A slot is free unless a test fills them: the waitlist intercept is the exception, not the page.
    vi.mocked(AuditCapacityService.full).mockResolvedValue(null);
    // Off unless a test turns it on: the CI job sets a placeholder ID for the e2e build.
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    // The site's own address: what tells an outside link from a link to this site.
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // While a slot is free a link to the audit page is only a link: nothing
  // listens for it, and nothing of the waitlist is sent to the browser.
  it('leaves links to the audit page alone while a slot is free', async () => {
    const { queryByTestId } = render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(queryByTestId('audits-full-intercept')).toBeNull();
  });

  // Decision: while audits are full, every link to the audit page, on every
  // page, opens the waitlist modal in the owner's words.
  it('puts the waitlist intercept on every page while audits are full, with the owner’s wording', async () => {
    vi.mocked(AuditCapacityService.full).mockResolvedValue(FULL);
    vi.mocked(getNonce).mockResolvedValue('n0nce');

    render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(vi.mocked(AuditsFullIntercept).mock.calls[0]?.[0]).toEqual({
      heading: FULL.heading,
      message: FULL.message,
      turnstileSiteKey: '1x00000000000000000000AA',
      nonce: 'n0nce',
    });
  });

  // The outside links' bubble shows by CSS; one script on the page hides the open one on Escape (WCAG 1.4.13).
  it('lets Escape hide the bubble of an outside link on any page', async () => {
    const { getByRole } = render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));
    const [{ link: outside } = { link: { label: '' } }] = footerSeed.externalLinks ?? [];
    const link = within(getByRole('contentinfo')).getByRole('link', { name: `${outside.label} (opens in a new tab)` });

    link.focus();
    fireEvent.keyDown(link, { key: 'Escape' });

    expect(link.querySelector('[data-tip]')).toHaveAttribute('data-tip-dismissed');
  });

  // React treats <html> as a singleton and applies its props to the document
  // element. The header is sticky and 1rem of frosted strip hangs below it, so
  // an anchor target or a focused field must land below both (WCAG 2.2, 2.4.11).
  it('scrolls an anchor target clear of the header and its frosted strip', async () => {
    render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(document.documentElement).toHaveClass('scroll-pt-24');
  });

  // The stylesheets are written into the page (`inlineCss`, `next.config.ts`), so nothing makes a browser wait
  // before it paints, and it would paint a page that is still arriving: a header with no hero under it, then
  // everything moved. The head holds the first paint for the page's last element instead.
  // The render puts what the layout writes into `<body>` in its own container, so the container's last element
  // is the page's.
  it('holds the first paint until the last element of the page has arrived', async () => {
    const { container } = render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));
    const holds = [...document.head.querySelectorAll('link[rel="expect"][blocking="render"]')];

    expect(holds.map((link) => link.getAttribute('href'))).toEqual([`#${container.lastElementChild?.id}`]);
  });

  // A font the response preloads holds Chromium's first paint until it arrives, for 100 ms at most. PageSpeed
  // Insights' phone run gives a page about that long to draw its first frame, and draws a page that misses it a
  // second or two later. See `docs/lessons/tooling/a-preloaded-font-held-the-phones-first-frame.md`.
  it('asks for neither font to be preloaded', () => {
    expect(fonts.asked.map(({ preload }) => preload)).toEqual([false, false]);
  });

  // The script has to run before `<body>` opens to hold the paint, so it is written into the head.
  it('holds the first paint for both fonts from the head, on a screen from md up', async () => {
    render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(fontLoads(document.head.querySelector('script'), true)).toEqual(["1em 'Manrope'", "1em 'IBM Plex Sans'"]);
  });

  it('holds a phone’s first paint for neither font', async () => {
    render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(fontLoads(document.head.querySelector('script'), false)).toEqual([]);
  });

  // The render puts what the layout writes into `<body>` in its own container, so the container's first element
  // is the body's.
  it('asks for both fonts as the body opens, on a phone too', async () => {
    const { container } = render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(fontLoads(container.firstElementChild, false)).toEqual(["1em 'Manrope'", "1em 'IBM Plex Sans'"]);
  });

  it('opens the footer with the legal name', async () => {
    const { getByRole } = render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(getByRole('contentinfo')).toHaveTextContent('Brave New Org, LLC');
  });

  // The consent banner is fixed over the foot of the screen, on top of the
  // action bar below lg. While it is on the page, the scroll area is padded
  // by its height too, so a focused link is never left under it.
  it('scrolls a focused element clear of the consent banner while it is showing', async () => {
    render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(document.documentElement).toHaveClass(
      'has-[[data-consent-banner]]:scroll-pb-72',
      'lg:has-[[data-consent-banner]]:scroll-pb-60'
    );
  });

  describe('with Google Analytics on', () => {
    beforeEach(() => {
      vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-AB12CD34EF');
      localStorage.clear();
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    // First in the page after the skip link, so a keyboard user reaches the
    // question before the header's links.
    it('asks for consent straight after the skip link', async () => {
      const { getByRole } = render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

      expect(getByRole('link', { name: 'Skip to content' }).nextElementSibling).toBe(
        getByRole('region', { name: 'Analytics cookies' })
      );
    });

    it('offers Cookie settings in the footer', async () => {
      const { getByRole } = render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

      expect(within(getByRole('contentinfo')).getByRole('button', { name: 'Cookie settings' })).toBeInTheDocument();
    });
  });

  it('neither asks for consent nor offers Cookie settings while Google Analytics is off', async () => {
    const { queryByRole } = render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect([
      queryByRole('region', { name: 'Analytics cookies' }),
      queryByRole('button', { name: 'Cookie settings' }),
    ]).toEqual([null, null]);
  });
});
