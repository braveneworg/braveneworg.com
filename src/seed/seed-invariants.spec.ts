/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { paragraph, richText } from './lexical';
import { type SeedSet, seedViolations } from './seed-invariants';

const DESCRIPTION = 'A description long enough for a search result to show, and short enough to fit in it whole.';

const CREDIT = {
  author: 'A. Photographer',
  license: 'CC BY 2.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Apex.jpg',
  changes: 'resized',
};

const town = (name: string): SeedSet['towns'][number] => ({
  slug: name.toLowerCase(),
  name,
  intro: `Websites for ${name} service businesses, built to be found.`,
  localHeading: `Why ${name} is its own market`,
  localBody: richText(paragraph(`${name} has grown fast.`), paragraph(`Most searches in ${name} are on a phone.`)),
  meta: { title: `Web design in ${name}`, description: `${DESCRIPTION} In ${name}.` },
  photos: [{ image: `${name.toLowerCase()}.webp-id` }],
});

/** A seed set that breaks no rule; each case below breaks one. */
const sound = (): SeedSet => ({
  services: [{ slug: 'rebuild', title: 'Rebuild', summary: DESCRIPTION }],
  pages: [
    { slug: 'home', title: 'Home', meta: { description: `${DESCRIPTION} Home.` } },
    { slug: 'about', title: 'About', meta: { description: `${DESCRIPTION} About.` } },
  ],
  posts: [{ slug: 'first', title: 'First', excerpt: DESCRIPTION, content: richText(paragraph('An article.')) }],
  towns: [town('Apex'), town('Cary')],
  caseStudies: [{ slug: 'ncps', title: 'NCPS', summary: DESCRIPTION }],
  media: [
    { filename: 'apex.webp', alt: 'Apex', credit: CREDIT },
    { filename: 'cary.webp', alt: 'Cary', credit: CREDIT },
  ],
  mediaIds: new Map([
    ['apex.webp', 'apex.webp-id'],
    ['cary.webp', 'cary.webp-id'],
  ]),
  globals: [{ note: 'An audit is {{auditPrice}}, and a shop is $2,500.' }],
});

/** The sound set with one part replaced. */
const withPart = <TKey extends keyof SeedSet>(key: TKey, value: SeedSet[TKey]): SeedSet => ({
  ...sound(),
  [key]: value,
});

const withTown = (change: Partial<SeedSet['towns'][number]>): SeedSet =>
  withPart('towns', [{ ...town('Apex'), ...change }, town('Cary')]);

describe('seedViolations', () => {
  it('finds nothing wrong with a sound seed set', () => {
    expect(seedViolations(sound())).toEqual([]);
  });

  describe('prices', () => {
    it('refuses a price stated as a number, which a changed price setting would not change', () => {
      const set = withPart('globals', [{ note: 'An audit is $250.' }]);

      expect(seedViolations(set)).toEqual(['The copy states $250 as a number: name the price by its token.']);
    });

    it.each(['$2,500 for a shop', '$250,000 a year'])('lets "%s" stand: it is a different amount', (note) => {
      expect(seedViolations(withPart('globals', [{ note }]))).toEqual([]);
    });

    it('refuses a token the Pricing global has no setting for', () => {
      const set = withPart('globals', [{ note: 'An audit is {{auditFee}}.' }]);

      expect(seedViolations(set)).toEqual(['The copy names a price token the Pricing global does not have.']);
    });
  });

  describe('links', () => {
    it('refuses the editor’s internal link, which the site draws as a link to "#"', () => {
      const content = richText(paragraph('An article.'));
      const set = withPart('posts', [
        { slug: 'first', title: 'First', excerpt: DESCRIPTION, content: { ...content, linkType: 'internal' } },
      ]);

      expect(seedViolations(set)).toEqual(['The copy holds an internal link: link a page of this site by its path.']);
    });
  });

  it('holds the towns to their rules among the rest', () => {
    expect(seedViolations(withTown({ localHeading: '' }))).toEqual(['apex: no heading over its own copy.']);
  });

  describe('what a search result shows', () => {
    it.each([
      ['short', 'Too short.', 10],
      ['long', 'x'.repeat(161), 161],
    ])('refuses a page description that is too %s', (_name, description, length) => {
      const set = withPart('pages', [
        { slug: 'home', title: 'Home', meta: { description } },
        { slug: 'about', title: 'About', meta: { description: `${DESCRIPTION} About.` } },
      ]);

      expect(seedViolations(set)).toEqual([
        `home: its description is ${length} characters, and a result shows 70 to 160.`,
      ]);
    });

    it('refuses a page with no description', () => {
      const set = withPart('pages', [{ slug: 'home', title: 'Home' }]);

      expect(seedViolations(set)).toEqual(['home: its description is 0 characters, and a result shows 70 to 160.']);
    });

    it('refuses two pages with one description', () => {
      const set = withPart('pages', [
        { slug: 'home', title: 'Home', meta: { description: DESCRIPTION } },
        { slug: 'about', title: 'About', meta: { description: DESCRIPTION } },
      ]);

      expect(seedViolations(set)).toEqual(['Two pages share one description: home, about.']);
    });

    it('refuses a package whose search title, with the business name after it, is cut off', () => {
      const set = withPart('services', [
        { slug: 'rebuild', title: 'Rebuild', summary: DESCRIPTION, meta: { title: 'x'.repeat(40) } },
      ]);

      expect(seedViolations(set)).toEqual(['rebuild: its search title runs to 61 characters, and a result shows 60.']);
    });

    it('lets a package title that just fits stand, and reads the name when it has no search title', () => {
      const set = withPart('services', [
        { slug: 'rebuild', title: 'Rebuild', summary: DESCRIPTION, meta: { title: 'x'.repeat(39) } },
        { slug: 'launch', title: 'x'.repeat(39), summary: `${DESCRIPTION} Launch.` },
      ]);

      expect(seedViolations(set)).toEqual([]);
    });

    it.each([
      ['a package', withPart('services', [{ slug: 'rebuild', title: 'Rebuild', summary: 'Short.' }]), 'rebuild'],
      ['a case study', withPart('caseStudies', [{ slug: 'ncps', title: 'NCPS', summary: 'Short.' }]), 'ncps'],
      [
        'an article',
        withPart('posts', [{ slug: 'first', title: 'First', excerpt: 'Short.', content: richText() }]),
        'first',
      ],
    ])('refuses %s described by a summary a result would not show whole', (_name, set, slug) => {
      expect(seedViolations(set)).toEqual([`${slug}: its description is 6 characters, and a result shows 70 to 160.`]);
    });

    it('reads a description of its own before the summary', () => {
      const set = withPart('caseStudies', [
        { slug: 'ncps', title: 'NCPS', summary: 'x'.repeat(191), meta: { description: DESCRIPTION } },
      ]);

      expect(seedViolations(set)).toEqual([]);
    });

    it('describes a town by its intro when it has no description of its own', () => {
      const set = withTown({ meta: { title: 'Web design in Apex' }, intro: 'Websites for Apex.' });

      expect(seedViolations(set)).toEqual([
        'apex: the search description does not name the town.',
        'apex: its description is 18 characters, and a result shows 70 to 160.',
      ]);
    });
  });

  describe('articles', () => {
    it('refuses a non-breaking space, which the editor leaves beside a link', () => {
      const set = withPart('posts', [
        { slug: 'first', title: 'First', excerpt: DESCRIPTION, content: richText(paragraph('An article.')) },
      ]);

      expect(seedViolations(set)).toEqual(['first: a non-breaking space in the article.']);
    });
  });
});
