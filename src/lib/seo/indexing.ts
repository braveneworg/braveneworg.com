/**
 * Whether search engines may index the site: the one switch.
 *
 * `false` keeps the published site out of search results in two ways, both
 * read from here. Every page says `noindex, nofollow` in its robots tag
 * (`siteRobots`, the frontend layout's metadata), and every response, pages,
 * images, feeds and the API alike, carries the same words in an
 * `X-Robots-Tag` header (`robotsHeaderRules`, `next.config.ts`).
 *
 * `robots.txt` goes on letting crawlers in either way. A crawler that may not
 * fetch a page never reads its `noindex`, and a search engine can then list
 * the bare address of a page another site links to.
 *
 * Opening the site is a pull request of its own: `true` here and in the pin
 * in `indexing.spec.ts`, nothing else (README "Launch checklist").
 */
export const SITE_INDEXABLE = false;

const INDEX = 'index, follow';
const NOINDEX = 'noindex, nofollow';

/** The `robots` of the frontend layout's metadata: what every page says unless it answers for itself. */
export const siteRobots = (indexable: boolean = SITE_INDEXABLE): { index: boolean; follow: boolean } => ({
  index: indexable,
  follow: indexable,
});

/** What Next writes into `<meta name="robots">` for `siteRobots`: the end-to-end check reads it off each page. */
export const robotsContent = (indexable: boolean = SITE_INDEXABLE): string => (indexable ? INDEX : NOINDEX);

/** A rule of `headers()` in `next.config.ts`. */
interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

/**
 * The header rules `next.config.ts` adds for crawlers: none once the site is
 * open, and `X-Robots-Tag: noindex, nofollow` on every path while it is
 * closed. A meta tag reaches only a crawler that fetches and parses the
 * HTML; the header goes out with everything.
 */
export const robotsHeaderRules = (indexable: boolean = SITE_INDEXABLE): HeaderRule[] =>
  indexable ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: NOINDEX }] }];
