/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { MediaSeed } from './media';
import type { SeedIds } from './refs';

/** As much of a town's seed as its rules read. */
export interface TownCopy {
  slug: string;
  name: string;
  intro?: string | null;
  localHeading?: string | null;
  /** Rich text. */
  localBody?: unknown;
  meta?: { title?: string | null; description?: string | null } | null;
  photos?: { image: unknown }[] | null;
}

const COMMONS_FILE = 'https://commons.wikimedia.org/wiki/File:';

/** Each block of a rich text field, as the text it holds. */
const paragraphsOf = (body: unknown): string[] =>
  ((body as { root?: { children?: unknown[] } } | undefined)?.root?.children ?? []).map(
    (block) =>
      JSON.stringify(block)
        .match(/"text":"((?:[^"\\]|\\.)*)"/g)
        ?.join(' ') ?? ''
  );

/** One line for each value two or more towns hold alike. */
const shared = (towns: TownCopy[], what: string, valuesOf: (town: TownCopy) => string[]): string[] => {
  const holders = new Map<string, string[]>();

  towns.forEach((town) => {
    new Set(valuesOf(town)).forEach((value) => {
      holders.set(value, [...(holders.get(value) ?? []), town.slug]);
    });
  });

  return [...holders.values()]
    .filter((slugs) => slugs.length > 1)
    .map((slugs) => `Two towns share one ${what}: ${slugs.join(', ')}.`);
};

const present = (value: string | null | undefined): string[] => (value ? [value] : []);

/** What is wrong with one town's copy, whatever the other towns say. */
const ofOneTown = ({ slug, name, intro, localHeading, localBody, meta }: TownCopy): string[] => {
  const title = meta?.title ?? '';
  const description = meta?.description ?? '';
  const paragraphs = paragraphsOf(localBody);
  const checks: [boolean, string][] = [
    [!intro?.includes(name), 'the intro does not name the town'],
    [!title.includes(name), 'the search title does not name the town'],
    [!description.includes(name), 'the search description does not name the town'],
    [title !== title.trim(), 'the search title has a space at an end'],
    [description !== description.trim(), 'the search description has a space at an end'],
    [!localHeading, 'no heading over its own copy'],
    [
      paragraphs.length < 2 || !paragraphs.join(' ').includes(name),
      'fewer than two paragraphs that are about the town',
    ],
    [paragraphs.some((text) => text.includes('**')), 'Markdown asterisks in its own copy'],
  ];

  return checks.filter(([broken]) => broken).map(([, problem]) => `${slug}: ${problem}.`);
};

const credited = ({ credit }: MediaSeed): boolean =>
  Boolean(
    credit?.author &&
    credit.license &&
    credit.licenseUrl.startsWith('https://') &&
    credit.sourceUrl.startsWith(COMMONS_FILE)
  );

/**
 * The rules that hold the town pages apart and honest. Every town's copy is
 * its own: it names the town, and no two towns share an intro, a heading, a
 * search title, a description or a paragraph. Every photograph of a town is
 * someone else's, from Wikimedia Commons, under a licence that asks for the
 * credit the page prints.
 */
export const townViolations = (towns: TownCopy[], media: MediaSeed[], mediaIds: SeedIds): string[] => {
  const shown = new Set(towns.flatMap(({ photos }) => (photos ?? []).map(({ image }) => image)));

  return [
    ...towns.flatMap(ofOneTown),
    ...shared(towns, 'intro', ({ intro }) => present(intro)),
    ...shared(towns, 'heading', ({ localHeading }) => present(localHeading)),
    ...shared(towns, 'search title', ({ meta }) => present(meta?.title)),
    ...shared(towns, 'search description', ({ meta }) => present(meta?.description)),
    ...shared(towns, 'paragraph', ({ localBody }) => paragraphsOf(localBody)),
    ...media
      .filter((seed) => shown.has(mediaIds.get(seed.filename)) && !credited(seed))
      .map(({ filename }) => `${filename}: a photograph of a town without its full credit.`),
  ];
};
