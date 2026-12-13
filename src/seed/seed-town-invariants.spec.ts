/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { paragraph, richText } from './lexical';
import type { MediaSeed } from './media';
import { type TownCopy as Town, townViolations } from './seed-town-invariants';

const DESCRIPTION = 'A description long enough for a search result to show, and short enough to fit in it whole.';

const CREDIT = {
  author: 'A. Photographer',
  license: 'CC BY 2.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Apex.jpg',
  changes: 'resized',
};

const town = (name: string): Town => ({
  slug: name.toLowerCase(),
  name,
  intro: `Websites for ${name} service businesses, built to be found.`,
  localHeading: `Why ${name} is its own market`,
  localBody: richText(paragraph(`${name} has grown fast.`), paragraph(`Most searches in ${name} are on a phone.`)),
  meta: { title: `Web design in ${name}`, description: `${DESCRIPTION} In ${name}.` },
  photos: [{ image: `${name.toLowerCase()}.webp-id` }],
});

/** Towns and their photographs, as the rules read them. */
interface Towns {
  towns: Town[];
  media: MediaSeed[];
}

/** Towns that break no rule; each case below breaks one. */
const SOUND: Towns = {
  towns: [town('Apex'), town('Cary')],
  media: [
    { filename: 'apex.webp', alt: 'Apex', credit: CREDIT },
    { filename: 'cary.webp', alt: 'Cary', credit: CREDIT },
  ],
};

const MEDIA_IDS = new Map([
  ['apex.webp', 'apex.webp-id'],
  ['cary.webp', 'cary.webp-id'],
]);

const withTowns = (towns: Town[]): Towns => ({ ...SOUND, towns });
const withMedia = (media: MediaSeed[]): Towns => ({ ...SOUND, media });
const withTown = (change: Partial<Town>): Towns => withTowns([{ ...town('Apex'), ...change }, town('Cary')]);

const violations = ({ towns, media }: Towns): string[] => townViolations(towns, media, MEDIA_IDS);

describe('townViolations', () => {
  it('finds nothing wrong with towns that are each their own', () => {
    expect(violations(SOUND)).toEqual([]);
  });

  it.each([
    ['an intro', { intro: 'Websites for service businesses, built to be found.' }, 'intro'],
    ['a search title', { meta: { ...town('Apex').meta, title: 'Web design' } }, 'search title'],
    ['a search description', { meta: { ...town('Apex').meta, description: DESCRIPTION } }, 'search description'],
  ])('refuses %s that does not name the town', (_name, change, part) => {
    expect(violations(withTown(change))).toEqual([`apex: the ${part} does not name the town.`]);
  });

  it.each([
    ['search title', { title: 'Web design in Apex ' }],
    ['search description', { description: `${DESCRIPTION} In Apex. ` }],
  ])('refuses a %s with a space at an end', (part, meta) => {
    const set = withTown({ meta: { ...town('Apex').meta, ...meta } });

    expect(violations(set)).toEqual([`apex: the ${part} has a space at an end.`]);
  });

  it.each<[string, (each: Town) => Town]>([
    ['intro', (each) => ({ ...each, intro: 'Websites for Apex and Cary service businesses, built to be found.' })],
    ['heading', (each) => ({ ...each, localHeading: 'Why it is its own market' })],
    ['search title', (each) => ({ ...each, meta: { ...each.meta, title: 'Web design in Apex and Cary' } })],
    ['search description', (each) => ({ ...each, meta: { ...each.meta, description: `${DESCRIPTION} Apex, Cary.` } })],
  ])('refuses two towns with one %s', (part, alike) => {
    const set = withTowns([alike(town('Apex')), alike(town('Cary'))]);

    expect(violations(set)).toEqual([`Two towns share one ${part}: apex, cary.`]);
  });

  it('refuses a town with no heading over its own copy', () => {
    expect(violations(withTown({ localHeading: '' }))).toEqual(['apex: no heading over its own copy.']);
  });

  it('refuses a town with fewer than two paragraphs of its own', () => {
    const set = withTown({ localBody: richText(paragraph('Apex has grown fast.')) });

    expect(violations(set)).toEqual(['apex: fewer than two paragraphs that are about the town.']);
  });

  it('refuses a town whose own copy never names it', () => {
    const set = withTown({
      localBody: richText(paragraph('It has grown fast.'), paragraph('Most search by phone.')),
    });

    expect(violations(set)).toEqual(['apex: fewer than two paragraphs that are about the town.']);
  });

  it('refuses a paragraph two towns share', () => {
    const shared = paragraph('Most searches for a local service are made on a phone.');
    const set = withTowns([
      { ...town('Apex'), localBody: richText(paragraph('Apex has grown fast.'), shared) },
      { ...town('Cary'), localBody: richText(paragraph('Cary has grown fast.'), shared) },
    ]);

    expect(violations(set)).toEqual(['Two towns share one paragraph: apex, cary.']);
  });

  it('refuses Markdown asterisks, which stay asterisks on the page', () => {
    const set = withTown({ localBody: richText(paragraph('Apex has **grown** fast.'), paragraph('Apex is busy.')) });

    expect(violations(set)).toEqual(['apex: Markdown asterisks in its own copy.']);
  });

  it.each([
    ['no credit', undefined],
    ['no author', { ...CREDIT, author: '' }],
    ['no licence', { ...CREDIT, license: '' }],
    ['a licence address that is not secure', { ...CREDIT, licenseUrl: 'http://creativecommons.org/' }],
    ['a source that is not its page on Wikimedia Commons', { ...CREDIT, sourceUrl: 'https://example.com/a.jpg' }],
  ])('refuses a photograph of a town with %s', (_name, credit) => {
    const set = withMedia([
      { filename: 'apex.webp', alt: 'Apex', ...(credit ? { credit } : {}) },
      { filename: 'cary.webp', alt: 'Cary', credit: CREDIT },
    ]);

    expect(violations(set)).toEqual(['apex.webp: a photograph of a town without its full credit.']);
  });

  it('asks no credit of a picture no town shows', () => {
    const set = withMedia([...SOUND.media, { filename: 'headshot.jpg', alt: 'The owner' }]);

    expect(violations(set)).toEqual([]);
  });
});
