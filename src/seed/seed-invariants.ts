/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { formatUsd } from '@/lib/format-usd';
import { PLAN_PRICES, resolvePriceTokens } from '@/lib/price-tokens';

import type { MediaSeed } from './media';
import type { SeedIds } from './refs';
import { type TownCopy, townViolations } from './seed-town-invariants';

/** As much of any seeded document as a search result is drawn from. */
interface Listed {
  slug: string;
  title: string;
  meta?: { title?: string | null; description?: string | null } | null;
}

interface Summarised extends Listed {
  summary: string;
}

interface Article extends Listed {
  excerpt: string;
  /** Rich text. */
  content: unknown;
}

/** Everything the seed writes that a rule reads. Each part takes the seed's own documents as they are. */
export interface SeedSet {
  services: Summarised[];
  pages: Listed[];
  posts: Article[];
  towns: TownCopy[];
  caseStudies: Summarised[];
  media: MediaSeed[];
  /** File name → id: how a town's photograph names its picture. */
  mediaIds: SeedIds;
  /** The copy with no slug: site settings, the header, the footer. */
  globals: readonly object[];
}

/** The layout closes every title but the home page's with the business name. */
const TITLE_SUFFIX = ' | Brave New Org, LLC';
/** About what a result shows of a title before it is cut off. */
const TITLE_LIMIT = 60;
/** A sentence or two. */
const DESCRIPTION_LENGTH = { min: 70, max: 160 };

/** `$250` is stated by "is $250." but not by an add-on's "$2,500" or by "$250,000". */
const states = (copy: string, amount: string): boolean =>
  copy
    .split(amount)
    .slice(1)
    .some((rest) => !/^[\d,]/.test(rest));

/**
 * Seeded copy never states one of the six prices: it names the price setting
 * by its token, so a price the owner changes in the Pricing global changes
 * in the copy. Nor does it link a page of this site by the editor's internal
 * link, which the site draws as a link to "#".
 */
const copyViolations = ({ services, pages, posts, towns, globals }: SeedSet): string[] => {
  const priced = JSON.stringify([services, pages, posts, globals]);

  return [
    ...Object.values(PLAN_PRICES)
      .map(formatUsd)
      .filter((amount) => states(priced, amount))
      .map((amount) => `The copy states ${amount} as a number: name the price by its token.`),
    ...(resolvePriceTokens(priced, PLAN_PRICES).includes('{{')
      ? ['The copy names a price token the Pricing global does not have.']
      : []),
    ...(JSON.stringify([pages, posts, towns]).includes('"linkType":"internal"')
      ? ['The copy holds an internal link: link a page of this site by its path.']
      : []),
  ];
};

const outOfRange = (docs: { slug: string; description: string }[]): string[] =>
  docs
    .filter(({ description: { length } }) => length < DESCRIPTION_LENGTH.min || length > DESCRIPTION_LENGTH.max)
    .map(
      ({ slug, description }) =>
        `${slug}: its description is ${description.length} characters, and a result shows ${DESCRIPTION_LENGTH.min} to ${DESCRIPTION_LENGTH.max}.`
    );

/**
 * What a search result shows of each document: a title of about 60
 * characters, and a description of one or two sentences. Without a
 * description of its own a document is described by its summary, its
 * excerpt or its intro. An article's title is the live site's, word for
 * word, so no rule here shortens one.
 */
const searchViolations = ({ services, pages, posts, towns, caseStudies }: SeedSet): string[] => {
  const pageDescriptions = pages.map(({ slug, meta }) => ({ slug, description: meta?.description ?? '' }));
  const sharing = pageDescriptions.filter(
    ({ description }, index) => pageDescriptions.findIndex((other) => other.description === description) !== index
  );

  return [
    ...outOfRange(pageDescriptions),
    ...sharing.map(({ slug, description }) => {
      const first = pageDescriptions.find((other) => other.description === description)?.slug;

      return `Two pages share one description: ${first}, ${slug}.`;
    }),
    ...services
      .map(({ slug, title, meta }) => ({ slug, length: `${meta?.title || title}${TITLE_SUFFIX}`.length }))
      .filter(({ length }) => length > TITLE_LIMIT)
      .map(
        ({ slug, length }) =>
          `${slug}: its search title runs to ${length} characters, and a result shows ${TITLE_LIMIT}.`
      ),
    ...outOfRange([
      ...[...services, ...caseStudies].map(({ slug, meta, summary }) => ({
        slug,
        description: meta?.description || summary,
      })),
      ...towns.map(({ slug, meta, intro }) => ({ slug, description: meta?.description || intro || '' })),
      ...posts.map(({ slug, meta, excerpt }) => ({ slug, description: meta?.description || excerpt })),
    ]),
  ];
};

/** The editor leaves a non-breaking space beside a link or a bold run; the seed writes ordinary spaces. */
const articleViolations = ({ posts }: SeedSet): string[] =>
  posts
    .filter(({ excerpt, content }) => `${excerpt}${JSON.stringify(content)}`.includes(' '))
    .map(({ slug }) => `${slug}: a non-breaking space in the article.`);

/**
 * The rules every seed set keeps, whatever its wording: one line for each
 * that is broken, none for a sound set. What the copy says is the owner's
 * and is held word for word elsewhere (`seed-data.spec.ts`); these are the
 * rules a new page, town or article meets before anyone has read it.
 */
export const seedViolations = (set: SeedSet): string[] => [
  ...copyViolations(set),
  ...townViolations(set.towns, set.media, set.mediaIds),
  ...searchViolations(set),
  ...articleViolations(set),
];
