/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { examplePosts } from '@/components/blog/example-posts';
import type { Post } from '@/payload-types';

import { buildRss, escapeXml } from './rss';

describe('escapeXml', () => {
  it('escapes the five XML special characters', () => {
    expect(escapeXml(`Tom & Jerry's "<site>"`)).toBe('Tom &amp; Jerry&apos;s &quot;&lt;site&gt;&quot;');
  });

  it('escapes an ampersand once, not twice', () => {
    expect(escapeXml('&amp;')).toBe('&amp;amp;');
  });
});

describe('buildRss', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.test');
  });

  it('is an RSS 2.0 channel for the blog', () => {
    expect(buildRss([])).toMatch(
      /^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss version="2.0"><channel><title>Brave New Org, LLC blog<\/title><link>https:\/\/braveneworg.test\/blog<\/link>/
    );
  });

  it('lists each post with its link, date and excerpt', () => {
    const xml = buildRss([examplePosts[0] as Post]);

    expect(xml).toContain(
      '<item><title>Why your site loses customers on a phone</title><link>https://braveneworg.test/blog/why-your-site-loses-customers-on-a-phone</link><guid>https://braveneworg.test/blog/why-your-site-loses-customers-on-a-phone</guid><pubDate>Thu, 05 Nov 2026 15:00:00 GMT</pubDate><description>Sample excerpt.</description></item>'
    );
  });

  it('escapes titles and excerpts so a post cannot break the feed', () => {
    const xml = buildRss([
      { ...(examplePosts[1] as Post), title: 'Wix vs. a <custom> site & more', excerpt: '"Quoted"' },
    ]);

    expect(xml).toContain('<title>Wix vs. a &lt;custom&gt; site &amp; more</title>');
  });
});
