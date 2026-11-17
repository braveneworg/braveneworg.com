import { draftMode } from 'next/headers';

import { render, within } from '@testing-library/react';

import { getNonce } from '@/lib/nonce';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';
import { footerSeed } from '@/seed/footer';
import { headerSeed } from '@/seed/header';
import { siteSettingsSeed } from '@/seed/site-settings';

import FrontendLayout, { metadata } from './layout';

// Vitest hoists vi.mock above the import, so the fonts never hit the network.
vi.mock('next/font/google', () => {
  const font = (): { variable: string } => ({ variable: '' });

  return { IBM_Plex_Sans: font, Manrope: font };
});
vi.mock('next/headers', () => ({ draftMode: vi.fn() }));
vi.mock('@/lib/nonce', () => ({ getNonce: vi.fn() }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({
  GlobalsRepository: { header: vi.fn(), footer: vi.fn(), siteSettings: vi.fn() },
}));
vi.mock('@/lib/repositories/TownsRepository', () => ({ TownsRepository: { list: vi.fn() } }));

// Next renders `robots: { index: false, follow: false }` as
// <meta name="robots" content="noindex, nofollow" />, which keeps the site out
// of search results until it is ready to launch.
describe('FrontendLayout metadata', () => {
  it('tells crawlers not to index the site', () => {
    expect(metadata.robots).toMatchObject({ index: false });
  });

  it('tells crawlers not to follow links', () => {
    expect(metadata.robots).toMatchObject({ follow: false });
  });

  // The legal name, not the header's brand, titles every page.
  it('titles every page with the legal name', () => {
    expect(metadata.title).toEqual({ default: 'Brave New Org, LLC', template: '%s | Brave New Org, LLC' });
  });

  it('describes the business under its legal name', () => {
    expect(metadata.description).toBe(
      'Brave New Org, LLC builds fast, mobile-first websites for local service businesses in the Triangle.'
    );
  });
});

describe('FrontendLayout', () => {
  beforeEach(() => {
    vi.mocked(draftMode).mockResolvedValue({ isEnabled: false } as Awaited<ReturnType<typeof draftMode>>);
    vi.mocked(getNonce).mockResolvedValue(undefined);
    vi.mocked(GlobalsRepository.header).mockResolvedValue({ id: 'header', ...headerSeed });
    vi.mocked(GlobalsRepository.footer).mockResolvedValue({ id: 'footer', ...footerSeed });
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({ id: 'settings', ...siteSettingsSeed });
    vi.mocked(TownsRepository.list).mockResolvedValue([]);
    // Off unless a test turns it on: the CI job sets a placeholder ID for the e2e build.
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // React treats <html> as a singleton and applies its props to the document
  // element. The header is sticky and 1rem of frosted strip hangs below it, so
  // an anchor target or a focused field must land below both (WCAG 2.2, 2.4.11).
  it('scrolls an anchor target clear of the header and its frosted strip', async () => {
    render(await FrontendLayout({ children: <p>Body</p>, params: Promise.resolve({}) }));

    expect(document.documentElement).toHaveClass('scroll-pt-24');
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
