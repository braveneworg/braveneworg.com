import { metadata } from './layout';

// Vitest hoists vi.mock above the import, so the fonts never hit the network.
vi.mock('next/font/google', () => {
  const font = (): { variable: string } => ({ variable: '' });

  return { IBM_Plex_Sans: font, Manrope: font };
});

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
});
