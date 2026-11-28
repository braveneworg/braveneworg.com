/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { postPath } from '@/lib/routes';
import type { Post } from '@/payload-types';

import { absoluteUrl, SITE_NAME } from './metadata';

/** Escapes text for an XML element body or attribute. `&` goes first so no entity is escaped twice. */
export const escapeXml = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

const item = ({ title, slug, publishedAt, excerpt }: Post): string => {
  const link = escapeXml(absoluteUrl(postPath(slug)));

  return [
    '<item>',
    `<title>${escapeXml(title)}</title>`,
    `<link>${link}</link>`,
    `<guid>${link}</guid>`,
    `<pubDate>${new Date(publishedAt).toUTCString()}</pubDate>`,
    `<description>${escapeXml(excerpt)}</description>`,
    '</item>',
  ].join('');
};

/** The blog as an RSS 2.0 feed, newest first as given. */
export const buildRss = (posts: Post[]): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>\n',
    '<rss version="2.0"><channel>',
    `<title>${SITE_NAME} blog</title>`,
    `<link>${escapeXml(absoluteUrl('/blog'))}</link>`,
    '<description>Brave New Org, LLC builds fast, mobile-first websites for local service businesses in the Triangle.</description>',
    '<language>en-us</language>',
    ...posts.map(item),
    '</channel></rss>',
  ].join('');
