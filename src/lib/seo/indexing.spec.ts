/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { robotsContent, robotsHeaderRules, robotsTxt, SITE_INDEXABLE, siteRobots } from './indexing';

describe('SITE_INDEXABLE', () => {
  // The switch, pinned: the owner opened the site to search engines in a pull request of its own that changed
  // this line with the constant (README "Launch checklist"). A change that flips the constant by accident fails
  // here.
  it('lets search engines crawl and index the site now the owner has opened it', () => {
    expect(SITE_INDEXABLE).toBe(true);
  });
});

describe('siteRobots', () => {
  it('asks to be indexed and followed once the site is open', () => {
    expect(siteRobots(true)).toEqual({ index: true, follow: true });
  });

  it('refuses both while the site is closed', () => {
    expect(siteRobots(false)).toEqual({ index: false, follow: false });
  });

  it('answers for the switch when it is not told', () => {
    expect(siteRobots()).toEqual(siteRobots(SITE_INDEXABLE));
  });
});

describe('robotsContent', () => {
  // What Next writes into `<meta name="robots">` for each answer of `siteRobots`.
  it.each([
    [true, 'index, follow'],
    [false, 'noindex, nofollow'],
  ])('with the site indexable %s reads "%s"', (indexable, content) => {
    expect(robotsContent(indexable)).toBe(content);
  });

  it('answers for the switch when it is not told', () => {
    expect(robotsContent()).toBe(robotsContent(SITE_INDEXABLE));
  });
});

describe('robotsHeaderRules', () => {
  // A crawler follows the most restrictive instruction it is given, so one such header would undo every page's
  // own `index, follow`.
  it('sends no header once the site is open', () => {
    expect(robotsHeaderRules(true)).toEqual([]);
  });

  // A meta tag reaches only a crawler that parses the HTML; the header goes out with images, feeds and the API too.
  it('tells crawlers to stay away on every path while the site is closed', () => {
    expect(robotsHeaderRules(false)).toEqual([
      { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ]);
  });

  it('answers for the switch when it is not told', () => {
    expect(robotsHeaderRules()).toEqual(robotsHeaderRules(SITE_INDEXABLE));
  });
});

describe('robotsTxt', () => {
  const SITEMAP = 'https://braveneworg.test/sitemap.xml';

  it('lets crawlers in once the site is open, but not into the admin, the API or the styleguide', () => {
    expect(robotsTxt(SITEMAP, true).rules).toEqual({
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/api', '/styleguide'],
    });
  });

  it('points at the sitemap once the site is open', () => {
    expect(robotsTxt(SITEMAP, true).sitemap).toBe(SITEMAP);
  });

  // The owner's decision (2026-11-21): while the site is closed, crawling itself is refused as well.
  it('keeps every crawler out of every path while the site is closed', () => {
    expect(robotsTxt(SITEMAP, false).rules).toEqual({ userAgent: '*', disallow: '/' });
  });

  // A sitemap beside "Disallow: /" would name pages the same file forbids fetching.
  it('names no sitemap while the site is closed', () => {
    expect(robotsTxt(SITEMAP, false)).not.toHaveProperty('sitemap');
  });

  it('answers for the switch when it is not told', () => {
    expect(robotsTxt(SITEMAP)).toEqual(robotsTxt(SITEMAP, SITE_INDEXABLE));
  });
});
