import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { formatDate } from '@/lib/format-date';
import { formatUsd } from '@/lib/format-usd';
import { isOutsideLink } from '@/lib/outside-link';
import { PLAN_PRICES, resolvePriceTokens } from '@/lib/price-tokens';

import { buildCaseStudies } from './case-studies';
import { categorySeeds } from './categories';
import { footerSeed } from './footer';
import { headerSeed } from './header';
import { privacyPolicy, termsOfService } from './legal';
import type { LexicalContent } from './lexical';
import { mediaSeeds } from './media';
import { buildPages, type SeedRefs } from './pages';
import { buildPosts } from './posts';
import { pricingSeed } from './pricing';
import { serviceSeeds } from './services';
import { siteSettingsSeed } from './site-settings';
import { buildTowns } from './towns';

/**
 * Copy and prices are owner decisions recorded in the business plan. The
 * constants below are copied from its "Services and pricing" table, and the
 * first test proves every one of them still appears there, so a price changed
 * in the seed without the plan (or the other way round) fails here.
 */
const PLAN = {
  'website-audit': {
    title: 'Website Audit',
    price: '$250',
    timeline: '2 business days',
  },
  'launch-site': { title: 'Launch Site', price: 'from $4,500', timeline: '3 weeks' },
  rebuild: { title: 'Rebuild', price: 'from $8,500', timeline: '4–6 weeks' },
  'growth-site': { title: 'Growth Site', price: 'from $14,000', timeline: '6–8 weeks' },
  'care-plan': {
    title: 'Care Plan',
    price: '$149/mo (Essential) · $299/mo (Plus: 5 hrs, priority response)',
    timeline: 'ongoing',
  },
} as const;

/**
 * Seeded copy never states one of the six prices: it names the price setting
 * by its token, so a price the owner changes in the Pricing global changes in
 * the copy. Read with the plan's prices, the seed says what the plan says.
 */
const atPlanPrices = <TContent>(content: TContent): TContent => resolvePriceTokens(content, PLAN_PRICES);

const PLAN_ADD_ONS = [
  { name: 'Online booking', price: '$750' },
  { name: 'Stripe payments or deposits', price: '$1,200' },
  { name: 'Light e-commerce under 50 products', price: '$2,500' },
  { name: 'Professional copywriting and photography through partners', price: 'pass-through plus 15%' },
  { name: 'Additional service-area pages', price: '$300 each' },
];

/**
 * The owner's decision on the audit price (README decisions log): there are
 * no free audits, every audit is $250. The plan's row says the same, so the
 * card keeps it word for word and no call to action calls an audit free.
 */
const AUDIT_CTA = { label: 'Request a website audit', href: '/audit' } as const;

const TOWNS = ['Wake Forest', 'Raleigh', 'Durham', 'Cary', 'Apex', 'Chapel Hill'];

/** The Maps URL API search for the town; "found in Google Maps" and every mention of the town link there. */
const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Wake+Forest%2C+NC';

const businessPlan = readFileSync(join(import.meta.dirname, '../../brave-new-org-business-plan.md'), 'utf-8');

const planRow = (title: string): string =>
  businessPlan.split('\n').find((line) => line.startsWith(`| ${title} `)) ?? '';

/** The media the owner uploaded, keyed by file name as the seed keys it. */
const NCPS_SCREENSHOT = 'ncpsweb-phone-1.webp';
const FAKE_FOUR_SCREENSHOT = 'fakefourrecords-mobile-1.webp';
const MKELLEY33_SCREENSHOT = 'mkelley33-phone.png';
const HEADSHOT = '2026-20-31-headshot.jpg';

/** The desktop screenshots of the same three sites the owner uploaded for the Work page, as the database names them. */
const NCPS_DESKTOP = 'ncpsweb-desktop-2.webp';
const MKELLEY33_DESKTOP = 'mkelley33-desktop-2.webp';
const FAKE_FOUR_DESKTOP = 'fakefourrecords-desktop-2.webp';

/** The Lexical text-format bit for bold. */
const BOLD = 1;

/** The text runs of a one-paragraph rich text field, each with whether it is bold. */
const textRuns = (content: LexicalContent): { text: string; bold: boolean }[] =>
  ((content.root.children[0]?.children ?? []) as { text: string; format: number }[]).map(({ text, format }) => ({
    text,
    bold: format === BOLD,
  }));

const ids = (slugs: string[]): Map<string, string> => new Map(slugs.map((slug) => [slug, `${slug}-id`]));

const mediaIds = (): Map<string, string> => ids(mediaSeeds.map(({ filename }) => filename));

const caseStudySeeds = buildCaseStudies({ media: mediaIds() });

const fakeRefs = (): SeedRefs => ({
  services: ids(serviceSeeds.map(({ slug }) => slug)),
  caseStudies: ids(caseStudySeeds.map(({ slug }) => slug)),
  towns: ids(
    buildTowns({ caseStudies: ids(['north-carolina-pro-services']), media: mediaIds() }).map(({ slug }) => slug)
  ),
  media: mediaIds(),
});

describe('the business-plan constants', () => {
  it.each(Object.values(PLAN))('$title matches its row in the plan', ({ title, price, timeline }) => {
    expect(planRow(title)).toEqual(expect.stringContaining(`| ${price}`));
    expect(planRow(title)).toEqual(expect.stringContaining(`| ${timeline}`));
  });

  it('lists the add-ons as the plan prices them', () => {
    const addOnsLine = (
      businessPlan.split('\n').find((line) => line.startsWith('Add-ons, priced separately')) ?? ''
    ).toLowerCase();

    expect(PLAN_ADD_ONS.filter(({ name, price }) => !addOnsLine.includes(`${name.toLowerCase()} (${price})`))).toEqual(
      []
    );
  });
});

describe('service seeds', () => {
  it('seeds the four products and the Care Plan, in plan order', () => {
    expect(serviceSeeds.map(({ slug }) => slug)).toEqual(Object.keys(PLAN));
  });

  it('gives every service a price and a timeline', () => {
    expect(serviceSeeds.every(({ price, timeline }) => price.length > 0 && timeline.length > 0)).toBe(true);
  });

  it('prices every service exactly as the plan does, at the plan’s prices', () => {
    expect(
      atPlanPrices(serviceSeeds).map(({ slug, title, price, timeline }) => ({ slug, title, price, timeline }))
    ).toEqual(Object.entries(PLAN).map(([slug, row]) => ({ slug, ...row })));
  });

  it('names every price by its token, so the Pricing global sets it', () => {
    expect(serviceSeeds.map(({ price }) => price)).toEqual([
      '{{auditPrice}}',
      'from {{launchSitePrice}}',
      'from {{rebuildPrice}}',
      'from {{growthSitePrice}}',
      '{{carePlanEssentialPrice}}/mo (Essential) · {{carePlanPlusPrice}}/mo (Plus: 5 hrs, priority response)',
    ]);
  });

  // The plan does not say who each package is for. The owner asked for the pages to be filled out
  // (2026-11-19), and each line is drawn from what that package includes; it is theirs to reword.
  it('says who each package is for', () => {
    expect(serviceSeeds.filter(({ whoFor }) => !whoFor)).toEqual([]);
  });

  it('splits the Care Plan into its Essential and Plus tiers', () => {
    expect(atPlanPrices(serviceSeeds).find(({ slug }) => slug === 'care-plan')?.tiers).toEqual([
      { name: 'Essential', price: '$149/mo', details: null },
      { name: 'Plus', price: '$299/mo', details: '5 hrs, priority response' },
    ]);
  });

  it('features the three packages the home page shows', () => {
    expect(serviceSeeds.filter(({ featured }) => featured).map(({ slug }) => slug)).toEqual([
      'launch-site',
      'rebuild',
      'growth-site',
    ]);
  });
});

describe('add-on seeds', () => {
  it('match the plan', () => {
    expect(pricingSeed.addOns).toEqual(PLAN_ADD_ONS);
  });
});

describe('price settings', () => {
  // A re-seed updates the Pricing global in place. The six prices are the
  // owner's to change in the admin, so the seed never writes them: a new
  // database starts at the plan's prices, and a changed price survives.
  it('are left out of the seed, so a re-seed never undoes a price the owner changed', () => {
    expect(Object.keys(pricingSeed)).toEqual(['addOns']);
  });

  const seededCopy = (): string =>
    JSON.stringify([
      serviceSeeds,
      buildPages(fakeRefs()),
      buildPosts({ categories: ids(categorySeeds.map(({ slug }) => slug)) }),
      siteSettingsSeed,
      headerSeed,
      footerSeed,
    ]);

  /** `$250` is stated by "is $250." but not by an add-on's "$2,500" or by "$250,000". */
  const states = (copy: string, amount: string): boolean =>
    copy
      .split(amount)
      .slice(1)
      .some((rest) => !/^[\d,]/.test(rest));

  it('are never stated as a number in seeded copy', () => {
    const copy = seededCopy();

    expect(
      Object.values(PLAN_PRICES)
        .map(formatUsd)
        .filter((amount) => states(copy, amount))
    ).toEqual([]);
  });

  it('are named only by tokens the Pricing global has', () => {
    expect(atPlanPrices(seededCopy())).not.toContain('{{');
  });
});

describe('town seeds', () => {
  const towns = buildTowns({
    caseStudies: new Map([['north-carolina-pro-services', 'ncps-id']]),
    media: mediaIds(),
  });

  /** Each paragraph of a town's own copy, as plain text. */
  const paragraphsOf = (body: unknown): string[] =>
    ((body as LexicalContent | undefined)?.root.children ?? []).map(
      (block) =>
        JSON.stringify(block)
          .match(/"text":"((?:[^"\\]|\\.)*)"/g)
          ?.join(' ') ?? ''
    );

  /** The Lexical text-format bit for bold. */
  const BOLD = 1;

  interface TownNode {
    type: string;
    format?: number | string;
    fields?: { linkType?: string; url?: string };
    children?: TownNode[];
  }

  /** Every node of a town's own copy, parents before children. */
  const townNodes = (body: unknown): TownNode[] => {
    const walk = (node: TownNode): TownNode[] => [node, ...(node.children ?? []).flatMap(walk)];

    return (((body as LexicalContent | undefined)?.root.children ?? []) as TownNode[]).flatMap(walk);
  };

  /** Everything each link in a town's own copy states: its kind and its address. */
  const linksOf = (body: unknown): { linkType?: string; url: string }[] =>
    townNodes(body)
      .filter(({ type }) => type === 'link')
      .map(({ fields }) => ({ ...fields, url: fields?.url ?? '' }));

  /** The runs of text in a town's own copy. */
  const runsOf = (body: unknown): TownNode[] => townNodes(body).filter(({ type }) => type === 'text');

  const photosOf = (slug: string): { image: unknown; caption: string }[] =>
    towns.find((town) => town.slug === slug)?.photos ?? [];

  it('cover the six towns the plan serves', () => {
    expect(towns.map(({ name, slug }) => ({ name, slug }))).toEqual(
      TOWNS.map((name) => ({ name, slug: name.toLowerCase().replace(' ', '-') }))
    );
  });

  it('link the NCPS case study as local proof where NCPS works', () => {
    expect(towns.filter(({ caseStudies }) => caseStudies?.includes('ncps-id')).map(({ name }) => name)).toEqual([
      'Raleigh',
      'Durham',
      'Cary',
      'Apex',
      'Chapel Hill',
    ]);
  });

  it('give every town a headline', () => {
    expect(towns.every(({ headline }) => headline.includes(' service businesses '))).toBe(true);
  });

  // The owner's headlines (mirrored 2026-11-21): two of the six offer applications as well.
  it("head every town with the owner's headline", () => {
    expect(towns.map(({ headline }) => headline)).toEqual([
      'Websites that bring Wake Forest service businesses more calls.',
      'Websites that bring Raleigh service businesses more calls.',
      'Websites that bring Durham service businesses more calls.',
      'Websites that bring Cary service businesses more calls.',
      'Websites and applications that bring Apex service businesses more calls.',
      'Websites and applications that bring Chapel Hill service businesses more calls.',
    ]);
  });

  // Six pages that differ by the town's name alone read to a search engine as one page six times. The intro
  // was each page's description in a search result until the owner wrote every town one of its own
  // (2026-11-21), so the intro is held to naming its town and no longer to a result's length.
  it('introduce every town in a sentence of its own that names it', () => {
    expect(towns.filter(({ name, intro }) => !intro?.includes(name)).map(({ slug }) => slug)).toEqual([]);
  });

  it('give every town a search title and a description of its own that name it', () => {
    const named = towns.filter(
      ({ name, meta }) => (meta?.title ?? '').includes(name) && (meta?.description ?? '').includes(name)
    );

    expect({
      named: named.length,
      titles: new Set(towns.map(({ meta }) => meta?.title)).size,
      descriptions: new Set(towns.map(({ meta }) => meta?.description)).size,
    }).toEqual({ named: towns.length, titles: towns.length, descriptions: towns.length });
  });

  // A title or a description is one line in a result: a space at either end is a slip of the keyboard.
  it('keep every search title and description trimmed', () => {
    expect(
      towns
        .flatMap(({ meta }) => [meta?.title ?? '', meta?.description ?? ''])
        .filter((value) => value !== value.trim())
    ).toEqual([]);
  });

  it('introduce no two towns alike', () => {
    expect(new Set(towns.map(({ intro }) => intro)).size).toBe(towns.length);
  });

  it("head every town's own copy with a heading of its own", () => {
    expect(new Set(towns.map(({ localHeading }) => localHeading).filter(Boolean)).size).toBe(towns.length);
  });

  it('write every town at least two paragraphs that are about it', () => {
    expect(
      towns.filter(({ name, localBody }) => {
        const paragraphs = paragraphsOf(localBody);

        return paragraphs.length < 2 || !paragraphs.join(' ').includes(name);
      })
    ).toEqual([]);
  });

  it('give no two towns the same paragraph', () => {
    const all = towns.flatMap(({ localBody }) => paragraphsOf(localBody));

    expect(new Set(all).size).toBe(all.length);
  });

  // The owner's copy (mirrored 2026-11-21) points to local businesses whose websites do it well, and says
  // of each town's that they are someone else's work. An outside link opens a new tab because of where it
  // goes (`isOutsideLink`), so the node states the address and nothing about a tab.
  it("name seventeen other businesses' websites, each by a secure address and nothing more", () => {
    const outside = towns.flatMap(({ localBody }) => linksOf(localBody)).filter(({ url }) => isOutsideLink(url));

    expect({
      count: outside.length,
      insecure: outside.filter(({ url }) => !url.startsWith('https://')),
      statingMore: outside.filter((fields) => Object.keys(fields).length !== 2 || fields.linkType !== 'custom'),
    }).toEqual({ count: 17, insecure: [], statingMore: [] });
  });

  // The live copy linked the audit page as an internal link, which the site draws as a link to "#"; the seed
  // writes the page's path, which it draws as a link to the page.
  it('link the audit page by its path from every town but Durham', () => {
    expect(
      towns.map(({ slug, localBody }) => ({
        slug,
        audit: linksOf(localBody).filter(({ url }) => !isOutsideLink(url)),
      }))
    ).toEqual([
      { slug: 'wake-forest', audit: [{ linkType: 'custom', url: '/audit' }] },
      { slug: 'raleigh', audit: [{ linkType: 'custom', url: '/audit' }] },
      { slug: 'durham', audit: [] },
      { slug: 'cary', audit: [{ linkType: 'custom', url: '/audit' }] },
      { slug: 'apex', audit: [{ linkType: 'custom', url: '/audit' }] },
      { slug: 'chapel-hill', audit: [{ linkType: 'custom', url: '/audit' }] },
    ]);
  });

  // The owner's sentence names the business without ", LLC". The seed wrote it with one until the owner
  // ruled that their own wording is mirrored as it stands (2026-11-22).
  it("open Wake Forest's copy with the name as the owner wrote it", () => {
    const wakeForest = towns.find(({ slug }) => slug === 'wake-forest');

    expect(paragraphsOf(wakeForest?.localBody)[0]).toContain('"Brave New Org is based in Wake Forest, so this is');
  });

  it("say in bold, once in every town's copy, that those websites are not this business's work", () => {
    expect(towns.map(({ localBody }) => runsOf(localBody).filter(({ format }) => format === BOLD).length)).toEqual([
      1, 1, 1, 1, 1, 1,
    ]);
  });

  // Asterisks typed for bold in the editor stay asterisks on the page.
  it('leave no Markdown in the copy', () => {
    expect(towns.flatMap(({ localBody }) => paragraphsOf(localBody)).filter((text) => text.includes('**'))).toEqual([]);
  });

  it.each(TOWNS.map((name) => ({ name, slug: name.toLowerCase().replace(' ', '-') })))(
    'picture $name twice, the town and then a neighborhood, each captioned with its name',
    ({ name, slug }) => {
      expect(photosOf(slug).map(({ caption }) => caption.includes(name))).toEqual([true, true]);
    }
  );

  // Every one is someone else's photograph, from Wikimedia Commons, under a licence that asks for credit.
  it('credit every photograph of a town to its author, its licence and its source', () => {
    const townPhotoIds = new Set(towns.flatMap(({ photos }) => (photos ?? []).map(({ image }) => image)));
    const townPhotos = mediaSeeds.filter(({ filename }) => townPhotoIds.has(`${filename}-id`));

    expect(
      townPhotos
        .filter(
          ({ credit }) =>
            !credit?.author ||
            !credit.license ||
            !credit.licenseUrl?.startsWith('https://') ||
            !credit.sourceUrl?.startsWith('https://commons.wikimedia.org/wiki/File:')
        )
        .map(({ filename }) => filename)
    ).toEqual([]);
  });

  it('use twelve photographs, none of them twice', () => {
    expect(new Set(towns.flatMap(({ photos }) => (photos ?? []).map(({ image }) => image))).size).toBe(12);
  });
});

describe('case-study seeds', () => {
  const [ncps, mkelley33, fakeFour] = caseStudySeeds;

  // The owner's order for the Work page (2026-11-14), which lists them as they were written: NCPS, the flagship,
  // then mkelley33.com, then Fake Four.
  it('seed NCPS, mkelley33.com and Fake Four, in that order', () => {
    expect(caseStudySeeds.map(({ slug, title, client, website }) => ({ slug, title, client, website }))).toEqual([
      {
        slug: 'north-carolina-pro-services',
        title: 'North Carolina Pro Services',
        client: 'North Carolina Pro Services',
        website: 'https://ncpsweb.com',
      },
      { slug: 'mkelley33', title: 'mkelley33.com', client: 'Michaux Kelley', website: 'https://mkelley33.com' },
      {
        slug: 'fake-four-inc',
        title: 'Fake Four Inc.',
        client: 'Fake Four Inc.',
        website: 'https://fakefourrecords.com',
      },
    ]);
  });

  // The design's teaser sentence, made of the plan's own facts about the site.
  it('summarise NCPS as the design does', () => {
    expect(ncps?.summary).toBe(
      'A Triangle home renovation company serving Raleigh, Durham, Chapel Hill, Cary and Apex. Quote and call buttons above the fold, seven services, a four-step process and three featured projects.'
    );
  });

  // The plan's row for mkelley33.com (blog, CV, open source), in plain words.
  it("summarise mkelley33.com as the founder's own site", () => {
    expect(mkelley33?.summary).toBe(
      "The founder's own site for engineering work: a technical blog, services, a CV and a contact page. Every part of it is open source."
    );
  });

  // The label in its own words, the owner's "work in progress", and the plan's sentence about the marketplace.
  it('summarise Fake Four as a redesign in progress', () => {
    expect(fakeFour?.summary).toBe(
      'An independent record label based in New Haven, CT. A redesign in progress: a music marketplace with payments, media delivery and accounts.'
    );
  });

  // The plan is the source of the copy, so it links every site a case study is about.
  it('are each about a site the business plan links', () => {
    expect(caseStudySeeds.map(({ website }) => businessPlan.includes(`(${website})`))).toEqual([true, true, true]);
  });

  it('say what was built for each', () => {
    expect(caseStudySeeds.map(({ built }) => (built ?? []).length > 0)).toEqual([true, true, true]);
  });

  // Metrics and the owner quotes are pending. Nothing is invented to fill them.
  it('leave metrics and testimonials empty until they are supplied', () => {
    expect(caseStudySeeds.map(({ metrics, testimonials }) => ({ metrics, testimonials }))).toEqual([
      { metrics: [], testimonials: [] },
      { metrics: [], testimonials: [] },
      { metrics: [], testimonials: [] },
    ]);
  });

  it('open each with the phone screenshot of its site the owner uploaded', () => {
    expect(caseStudySeeds.map(({ heroImage }) => heroImage)).toEqual([
      `${NCPS_SCREENSHOT}-id`,
      `${MKELLEY33_SCREENSHOT}-id`,
      `${FAKE_FOUR_SCREENSHOT}-id`,
    ]);
  });

  // The Work page shows each site in a browser window beside its summary.
  it('picture each site on a desktop for the Work page', () => {
    expect(caseStudySeeds.map(({ desktopImage }) => desktopImage)).toEqual([
      `${NCPS_DESKTOP}-id`,
      `${MKELLEY33_DESKTOP}-id`,
      `${FAKE_FOUR_DESKTOP}-id`,
    ]);
  });

  // A hero's case study link shows only for a published case study.
  it('publish every one, so a case study link has a page to open', () => {
    expect(caseStudySeeds.map(({ _status }) => _status)).toEqual(['published', 'published', 'published']);
  });

  it('refuse to build without the screenshot', () => {
    expect(() => buildCaseStudies({ media: new Map() })).toThrow(`Seed has no media doc "${NCPS_SCREENSHOT}"`);
  });
});

// The seven files the owner uploaded through the admin, mirrored into
// `src/seed/media/` under the file names the database holds, so a re-seed
// finds each one and never uploads it again. The alt text is theirs, word for
// word. The three desktop screenshots follow the phone ones: the owner's
// uploads for the Work page (mirrored 2026-11-15).
describe('media seeds', () => {
  // An upload of the owner's has no credit; a photograph from elsewhere always has one (the town seeds hold that).
  it('carry the NCPS, Fake Four and mkelley33 screenshots and the headshot, then the desktop screenshots', () => {
    expect(mediaSeeds.filter(({ credit }) => credit === undefined)).toEqual([
      { filename: NCPS_SCREENSHOT, alt: 'ncpsweb.com screenshot' },
      { filename: FAKE_FOUR_SCREENSHOT, alt: 'Redesign and development of Fake Four Inc. (Work in Progress)' },
      { filename: HEADSHOT, alt: 'Michaux Kelley, Founder and Principal Engineer of Brave New Org, LLC' },
      { filename: MKELLEY33_SCREENSHOT, alt: 'My professional development website' },
      { filename: NCPS_DESKTOP, alt: 'NCPS desktop site image' },
      { filename: MKELLEY33_DESKTOP, alt: 'mkelley33.com my professional development site' },
      { filename: FAKE_FOUR_DESKTOP, alt: 'Fake Four Inc. (WIP) record label site' },
    ]);
  });
});

describe('page seeds', () => {
  const pages = buildPages(fakeRefs());

  it('seed the home, services, work, about, audit, quote, contact, privacy and terms pages', () => {
    expect(pages.map(({ slug }) => slug)).toEqual([
      'home',
      'services',
      'work',
      'about',
      'audit',
      'quote',
      'contact',
      'privacy',
      'terms',
    ]);
  });

  // The contact page's own channels are listed by the route from Site
  // settings, so the page document carries only the heading and one line.
  it('introduce the contact page without a reply-time promise', () => {
    const contact = pages.find(({ slug }) => slug === 'contact');

    expect({
      title: contact?.title,
      blocks: contact?.layout.map(({ blockType }) => blockType),
      promisesTime: /business day|hours/i.test(JSON.stringify(contact?.layout)),
    }).toEqual({ title: 'Contact', blocks: ['hero'], promisesTime: false });
  });

  // The quote page (owner, 2026-11-22): the route adds the form under the
  // hero. The heading is the page's name and nothing stands under it.
  it('head the quote page with its name and no line under it', () => {
    const quote = pages.find(({ slug }) => slug === 'quote');

    expect({ title: quote?.title, layout: quote?.layout }).toEqual({
      title: 'Request a quote',
      layout: [{ blockType: 'hero', heading: 'Request a quote' }],
    });
  });

  // The copy promises "soon" and no more: the owner has committed to no reply time.
  it('describe the quote page without a reply-time promise', () => {
    const quote = pages.find(({ slug }) => slug === 'quote');

    expect(/business day|hours|within/i.test(quote?.meta?.description ?? 'within')).toBe(false);
  });

  // The quote band (owner, 2026-11-22): flush under the packages on the home
  // page and on the Services page, for a visitor none of them fits.
  it.each(['home', 'services'])('set the quote band straight under the packages on the %s page', (slug) => {
    const blocks = pages.find((page) => page.slug === slug)?.layout.map(({ blockType }) => blockType) ?? [];

    expect(blocks[blocks.indexOf('packagesGrid') + 1]).toBe('quoteBand');
  });

  it('put the quote band on those two pages and no other', () => {
    expect(
      pages.filter(({ layout }) => layout.some(({ blockType }) => blockType === 'quoteBand')).map(({ slug }) => slug)
    ).toEqual(['home', 'services']);
  });

  // The owner's sentence, "one of" added with their agreement, and the four words they set in bold.
  it('lead every quote band with the owner’s sentence, "tell us what you want" in bold', () => {
    const sentences = pages
      .flatMap(({ layout }) => layout)
      .flatMap((block) => (block.blockType === 'quoteBand' ? [textRuns(block.sentence)] : []));

    expect(sentences).toEqual(
      Array.from({ length: 2 }, () => [
        { text: "If one of the packages above doesn't fit your needs, ", bold: false },
        { text: 'tell us what you want', bold: true },
        { text: ' for your website by choosing one of the following ways to let us know:', bold: false },
      ])
    );
  });

  // The About page: the owner's headshot beside the bio, seeded from
  // `src/seed/media/`; the placeholder only holds the slot should the photo be
  // removed in the admin.
  it('lay the about page out as a headshot beside the bio', () => {
    expect(pages.find(({ slug }) => slug === 'about')?.layout.map(({ blockType }) => blockType)).toEqual([
      'hero',
      'profile',
      'ctaBanner',
    ]);
  });

  it('seed the headshot beside the bio, with a placeholder to hold its slot', () => {
    expect(pages.find(({ slug }) => slug === 'about')?.layout[1]).toMatchObject({
      blockType: 'profile',
      image: `${HEADSHOT}-id`,
      imagePlaceholder: 'Headshot',
    });
  });

  it('give every page at least one layout block', () => {
    expect(pages.every(({ layout }) => layout.length > 0)).toBe(true);
  });

  const homeBlock = (blockType: string): object | undefined =>
    pages.find(({ slug }) => slug === 'home')?.layout.find((block) => block.blockType === blockType);

  it('lead the home page with the plan headline and audit CTA', () => {
    const hero = pages.find(({ slug }) => slug === 'home')?.layout[0];

    expect(hero).toMatchObject({
      blockType: 'hero',
      heading: 'Websites that bring Triangle service businesses more calls.',
      primaryCta: AUDIT_CTA,
    });
  });

  // The home page in the design's order, but for the towns, which the owner
  // moved up from the foot of the page to the white above the packages' paper
  // band (2026-11-21). The how-it-works strip is the owner's pick from round
  // two, and reviews show only once a client has given one (the block renders
  // nothing until then).
  it('lay the home page out as the design does, with the towns above the packages', () => {
    expect(pages.find(({ slug }) => slug === 'home')?.layout.map(({ blockType }) => blockType)).toEqual([
      'hero',
      'statRow',
      'townsServed',
      'packagesGrid',
      'quoteBand',
      'processSteps',
      'caseStudyTeaser',
      'testimonials',
      'ctaBanner',
    ]);
  });

  // The "3 · Blueprint" design: the location linked to its map, the eyebrow
  // the owner extended, a second CTA to the work page and the phone frame,
  // showing the NCPS screenshot the owner uploaded, with the placeholder kept
  // for a frame whose image is ever removed.
  it('dress the home hero as the design does', () => {
    expect(homeBlock('hero')).toMatchObject({
      location: { label: 'Wake Forest, NC', href: MAPS_URL },
      eyebrow: 'Serving the Triangle, surrounding communities, and beyond',
      secondaryCta: { label: 'See our work', href: '/work' },
      image: `${NCPS_SCREENSHOT}-id`,
      imagePlaceholder: 'Phone screenshot: client site, above the fold',
    });
  });

  // The screenshot is of ncpsweb.com: the live site link names it and the
  // case study link opens the NCPS case study.
  it('caption the home hero screenshot with its live site and its case study', () => {
    expect(homeBlock('hero')).toMatchObject({
      imageWebsite: 'https://ncpsweb.com',
      imageCaseStudy: 'north-carolina-pro-services-id',
    });
  });

  // The owner's About hero, as edited in the admin: the eyebrow and state
  // added, links to LinkedIn and mkelley33.com in place of the audit CTAs, and
  // the Fake Four work in progress in the phone frame. The heading and the
  // line under it are the owner's too (mirrored 2026-11-21), and the heading
  // stops at the name as theirs does: the seed adds no ", LLC" to wording
  // that is the owner's own (2026-11-22).
  it('dress the about hero as the owner did', () => {
    const about = pages.find(({ slug }) => slug === 'about')?.layout[0];

    expect(about).toEqual({
      blockType: 'hero',
      eyebrow: 'Serving the Triangle, surrounding communities, and beyond',
      heading: 'About Brave New Org',
      subheading: 'Website application design and development by Michaux Kelley, senior engineer in Wake Forest, NC',
      primaryCta: { label: 'Connect with me on LinkedIn', href: 'https://www.linkedin.com/in/mkelley33/' },
      secondaryCta: { label: 'Visit my technical blog and website', href: 'https://mkelley33.com' },
      image: `${FAKE_FOUR_SCREENSHOT}-id`,
      imagePlaceholder: 'Re-design and development of Fake Four Inc. (Work in Progress)',
      // The staging site of the redesign in the frame, and the case study about it.
      imageWebsite: 'https://fakefourrecords.com',
      imageCaseStudy: 'fake-four-inc-id',
    });
  });

  // The owner gave the contact hero the home hero's location line, linked to
  // the short Maps link they chose, and the same eyebrow.
  it('place the contact hero as the owner did', () => {
    const contact = pages.find(({ slug }) => slug === 'contact')?.layout[0];

    expect(contact).toMatchObject({
      location: { label: 'Wake Forest, NC', href: 'https://maps.app.goo.gl/uwWkttmXFnyHn4CK8' },
      eyebrow: 'Serving the Triangle, surrounding communities, and beyond',
    });
  });

  // The values and the icons are the design's. The words under them are the owner's, as edited in the admin
  // (mirrored 2026-11-23).
  it('state the four outcomes in the owner’s words, each under its icon', () => {
    expect(homeBlock('statRow')).toMatchObject({
      stats: [
        { value: '<2 s', label: 'Less than 2 seconds to load on a phone', icon: 'zap' },
        { value: 'AA', label: 'WCAG AA 2.2 every page accessible to every customer', icon: 'person-standing' },
        { value: '24/7', label: 'Monitored, backed up, patched', icon: 'shield-check' },
        { value: 'Local', label: 'Found in Google Maps', icon: 'map-pin', href: MAPS_URL },
      ],
    });
  });

  // The heading is the owner's, as edited in the admin (mirrored 2026-11-10).
  it('title the packages as the owner did and close them with the Care Plan note behind a wrench', () => {
    expect(homeBlock('packagesGrid')).toMatchObject({
      heading: 'Flexible prices. No surprises. Financing available.',
      intro: 'Pick the package that fits where your business is today.',
      note: 'Every site can stay on a Care Plan: hosting, backups, monitoring and monthly changes from {{carePlanEssentialPrice}}/mo.',
      noteIcon: 'wrench',
    });
  });

  // The plan's sales conversation: "Audit → 20-minute call about their
  // business, not the site → one-page proposal with a single recommended
  // package ***REMOVED*** → deposit."
  it('walk the sales conversation of the plan in four steps', () => {
    expect([
      businessPlan.includes('Audit → 20-minute call about their business, not the site → one-page proposal'),
      (homeBlock('processSteps') as { steps: { title: string; icon: string }[] }).steps.map(({ title, icon }) => ({
        title,
        icon,
      })),
    ]).toEqual([
      true,
      [
        { title: 'Audit', icon: 'video' },
        { title: '20-minute call', icon: 'message-circle' },
        { title: 'One-page proposal', icon: 'file-text' },
        { title: 'Deposit', icon: 'wallet' },
      ],
    ]);
  });

  it('leave the packages without a button, as the design does', () => {
    expect(homeBlock('packagesGrid')).not.toHaveProperty('cta');
  });

  it('introduce the case study by its category, behind a home glyph', () => {
    expect(homeBlock('caseStudyTeaser')).toMatchObject({ heading: 'Case study · Home services', icon: 'home' });
  });

  it('close every page that has a band with the design audit band', () => {
    const bands = pages.flatMap(({ layout }) => layout.filter((block) => block.blockType === 'ctaBanner'));

    expect(new Set(bands.map((band) => JSON.stringify(band)))).toEqual(
      new Set([
        JSON.stringify({
          blockType: 'ctaBanner',
          heading: 'Send us your website.',
          body: "Within 2 business days of payment we'll send back a 5-minute recorded video: what's slow, what's broken on a phone, and what to fix first.",
          icon: 'video',
          cta: AUDIT_CTA,
        }),
      ])
    );
  });

  it('link every call to action for the audit with the same unpriced label', () => {
    const auditLinks = [
      headerSeed.cta,
      ...(footerSeed.links ?? []).map(({ link }) => link),
      ...pages.flatMap(({ layout }) =>
        layout.flatMap((block) =>
          block.blockType === 'hero'
            ? [block.primaryCta, block.secondaryCta]
            : block.blockType === 'ctaBanner'
              ? [block.cta]
              : []
        )
      ),
    ].filter((link) => link?.href === '/audit');

    expect(new Set(auditLinks.map((link) => link?.label))).toEqual(new Set([AUDIT_CTA.label]));
  });

  it('title the audit page with the call to action and state the price', () => {
    const audit = pages.find(({ slug }) => slug === 'audit');

    expect({
      title: audit?.title,
      statesPrice: JSON.stringify(audit?.layout).includes('A website audit is {{auditPrice}}.'),
    }).toEqual({
      title: AUDIT_CTA.label,
      statesPrice: true,
    });
  });

  it('show the three featured packages on the home page', () => {
    const grid = pages
      .find(({ slug }) => slug === 'home')
      ?.layout.find(({ blockType }) => blockType === 'packagesGrid');

    expect(grid).toMatchObject({ services: ['launch-site-id', 'rebuild-id', 'growth-site-id'] });
  });

  // The owner's Services hero, as edited in the admin (mirrored 2026-11-10):
  // an eyebrow, their own subheading and the mkelley33.com screenshot in the
  // phone frame, captioned with its live site and its case study (2026-11-14).
  it('dress the services hero as the owner did', () => {
    expect(pages.find(({ slug }) => slug === 'services')?.layout[0]).toEqual({
      blockType: 'hero',
      eyebrow: 'Services that grow and strengthen your business',
      heading: 'Services',
      subheading: 'Four flexibly-priced products and one recurring plan.',
      image: `${MKELLEY33_SCREENSHOT}-id`,
      imageWebsite: 'https://mkelley33.com',
      imageCaseStudy: 'mkelley33-id',
    });
  });

  // Owner rule (2026-11-14): a phone screenshot never stands alone. Every hero that shows one names the pictured
  // site above the frame and links the case study below it, and both agree with the case study itself.
  it('caption every hero screenshot with the site and the case study of that screenshot', () => {
    const captions = pages
      .flatMap(({ layout }) => layout)
      .filter((block) => block.blockType === 'hero')
      .filter(({ image }) => image !== undefined)
      .map(({ image, imageWebsite, imageCaseStudy }) => ({
        heroImage: image,
        website: imageWebsite,
        caseStudy: imageCaseStudy,
      }));

    expect(captions).toEqual(
      caseStudySeeds.map(({ slug, heroImage, website }) => ({ heroImage, website, caseStudy: `${slug}-id` }))
    );
  });

  it('show every service on the services page', () => {
    const grid = pages
      .find(({ slug }) => slug === 'services')
      ?.layout.find(({ blockType }) => blockType === 'packagesGrid');

    expect(grid).toMatchObject({ services: serviceSeeds.map(({ slug }) => `${slug}-id`) });
  });

  // The hero's phone hangs over the top right corner of the packages, and their heading holds the list below the
  // phone's foot. The intro stands in that height (owner request, 2026-11-15) and says what the plan says of every
  // package: a published starting price, a scope set for the client, a payment schedule agreed in the proposal,
  // and financing.
  it('introduce the packages on the services page with how they are listed and priced', () => {
    const grid = pages
      .find(({ slug }) => slug === 'services')
      ?.layout.find(({ blockType }) => blockType === 'packagesGrid');

    expect(grid).toMatchObject({
      intro:
        'Every package is listed below with what it includes, its starting price and how long it takes. Each project is scoped for you from that price, and the payment schedule is agreed in your proposal. Financing is available.',
    });
  });

  // The privacy policy and the terms are page content like any other, so the
  // owner edits them in the admin: a hero that names the document, then the
  // document itself in one rich text block (`legal.ts`).
  it('hold the privacy policy and the terms of service in a rich text block under their names', () => {
    expect(
      ['privacy', 'terms'].map((legalSlug) => {
        const { title, layout } = pages.find(({ slug }) => slug === legalSlug) ?? {};

        return { title, layout };
      })
    ).toEqual([
      {
        title: 'Privacy Policy',
        layout: [
          { blockType: 'hero', heading: 'Privacy Policy', subheading: 'How this site handles your information.' },
          { blockType: 'richText', content: privacyPolicy },
        ],
      },
      {
        title: 'Terms of Service',
        layout: [
          { blockType: 'hero', heading: 'Terms of Service', subheading: 'The terms for using this site.' },
          { blockType: 'richText', content: termsOfService },
        ],
      },
    ]);
  });

  it('refuse to build a page that names a document the seed did not create', () => {
    expect(() => buildPages({ ...fakeRefs(), services: new Map() })).toThrow('Seed has no services doc "launch-site"');
  });
});

describe('global seeds', () => {
  it('name the business and its home town, with its map', () => {
    expect(siteSettingsSeed).toMatchObject({
      businessName: 'Brave New Org, LLC',
      locality: 'Wake Forest',
      region: 'NC',
      mapsUrl: MAPS_URL,
    });
  });

  // The name an invoice gives as the person to contact: the founder, as the About page already names them.
  it('name the owner, for invoices and estimates', () => {
    expect(siteSettingsSeed.ownerName).toBe('Michaux Kelley');
  });

  // The owner's decision (2026-11-11): the name carries ", LLC" everywhere but
  // the header brand.
  it('describe the business under its legal name', () => {
    expect(siteSettingsSeed.description).toBe(
      'Brave New Org, LLC builds fast, mobile-first websites for local service businesses in the Triangle of NC and beyond.'
    );
  });

  it('open the footer with the legal name', () => {
    expect(footerSeed.legal).toBe('Brave New Org, LLC');
  });

  // The owner's real number, entered in Site settings; the 555 placeholder
  // is gone from the seed.
  it('ring the business on its own number', () => {
    expect(siteSettingsSeed.phone).toBe('(919) 434-7561');
  });

  // The design draws each package with a glyph in place of its number.
  it('give every service its glyph', () => {
    expect(serviceSeeds.map(({ slug, icon }) => `${slug}:${icon}`)).toEqual([
      'website-audit:video',
      'launch-site:flag',
      'rebuild:hammer',
      'growth-site:trending-up',
      'care-plan:wrench',
    ]);
  });

  // Texting is not in the plan, so the line after the footer's number stays the owner's to fill.
  it('leave the footer contact note to the owner', () => {
    expect(footerSeed.contactNote).toBeUndefined();
  });

  // The owner's public address, shown in the footer and on the contact page.
  it('give the business its public email', () => {
    expect(siteSettingsSeed.email).toBe('web@braveneworg.com');
  });

  // Home comes first (owner decision, 2026-11-21): the logo links home too, but not every visitor looks for it there.
  it('open the header nav with Home and end it with Contact', () => {
    expect((headerSeed.navItems ?? []).map(({ link }) => link)).toEqual([
      { label: 'Home', href: '/' },
      { label: 'Services', href: '/services' },
      { label: 'Work', href: '/work' },
      { label: 'About', href: '/about' },
      { label: 'Blog', href: '/blog' },
      { label: 'Contact', href: '/contact' },
    ]);
  });

  it('end the header with the audit CTA', () => {
    expect(headerSeed.cta).toEqual(AUDIT_CTA);
  });

  // The design's footer: the company links; the nav carries the rest.
  it('keep the footer to the company links', () => {
    expect((footerSeed.links ?? []).map(({ link }) => link.label)).toEqual([
      'About',
      'Blog',
      'Contact',
      'Privacy',
      'Terms',
    ]);
  });

  it('link mkelley33.com from the footer only', () => {
    expect(
      [headerSeed.navItems, footerSeed.externalLinks].map((links) => JSON.stringify(links).includes('mkelley33'))
    ).toEqual([false, true]);
  });
});

describe('category seeds', () => {
  it('seed one category for the owner-facing articles, so the list is not a taxonomy of one', () => {
    expect(categorySeeds).toEqual([{ title: 'For owners', slug: 'for-owners' }]);
  });
});

/**
 * The first article was agreed line by line with the owner (2026-11-11):
 * the follow-up asset for outreach videos and partner intros, written for any
 * local service business, under 600 words, five numbered reasons each with a
 * self-check, "we" meaning the business and never a staff, the $250 audit as
 * the one call to action and the one link. The tests below pin those
 * decisions, not the prose.
 */
describe('post seeds', () => {
  interface LexicalNode {
    type: string;
    text?: string;
    format?: number | string;
    tag?: string;
    fields?: { linkType?: string; url?: string };
    children?: LexicalNode[];
  }

  const nodesOf = (content: LexicalContent): LexicalNode[] => {
    const walk = (node: LexicalNode): LexicalNode[] => [node, ...(node.children ?? []).flatMap(walk)];

    return (content.root.children as LexicalNode[]).flatMap(walk);
  };

  const textOf = (content: LexicalContent): string =>
    nodesOf(content)
      .filter(({ type }) => type === 'text')
      .map(({ text }) => text ?? '')
      .join(' ');

  const posts = buildPosts({ categories: new Map([['for-owners', 'for-owners-id']]) });

  const postAt = (index: number): NonNullable<(typeof posts)[number]> => {
    const seed = posts.at(index);

    if (seed === undefined) {
      throw new Error(`The seed has no post at ${index}`);
    }

    return seed;
  };

  const post = postAt(0);

  it('seed the articles in the order they were published', () => {
    expect(posts.map(({ slug }) => slug)).toEqual([
      'why-your-website-loses-customers-on-a-phone',
      'an-accessible-website-is-one-more-customers-can-use',
      'your-website-isnt-finished-at-launch-why-updates-and-backups-matter',
      'how-we-get-your-business-found-in-local-search-and-beyond',
    ]);
  });

  // The seed gave it a shorter search title (2026-11-19) that never reached the live article, which has
  // none. The owner asked for the live site's (2026-11-26), so a result shows the headline.
  it('give the first article no search title of its own, as on the live site', () => {
    expect(post.meta).toBeUndefined();
  });

  // Owner, 2026-11-23: every article says who wrote it. The live site stores no name on any of the four,
  // so each reads as the owner's, and the seed says the same.
  it('name the owner as the writer of every article', () => {
    expect(posts.map(({ author }) => author)).toEqual([
      'Michaux Kelley',
      'Michaux Kelley',
      'Michaux Kelley',
      'Michaux Kelley',
    ]);
  });

  it('seed the first launch article under its agreed slug and title', () => {
    expect({ slug: post.slug, title: post.title }).toEqual({
      slug: 'why-your-website-loses-customers-on-a-phone',
      title: 'Why your website loses customers on a phone',
    });
  });

  // The owner published it on the live site on 2026-11-15, unchanged, under the date it was written.
  it('is published, dated the day it was written, as it is on the live site', () => {
    expect({ status: post._status, day: formatDate(post.publishedAt) }).toEqual({
      status: 'published',
      day: 'November 11, 2026',
    });
  });

  it('file it under For owners with no hero image', () => {
    expect({ categories: post.categories, heroImage: post.heroImage }).toEqual({
      categories: ['for-owners-id'],
      heroImage: undefined,
    });
  });

  it('keep the excerpt short enough for a search result', () => {
    expect(post.excerpt.length).toBeLessThanOrEqual(155);
  });

  it('stay under the 600-word cap, title included', () => {
    const words = `${post.title} ${textOf(post.content)}`.split(/\s+/).filter(Boolean);

    expect(words.length).toBeLessThanOrEqual(600);
  });

  it('make five numbered reasons, each a second-level heading', () => {
    const numbered = nodesOf(post.content)
      .filter(({ type, tag }) => type === 'heading' && tag === 'h2')
      .map(({ children }) => children?.[0]?.text ?? '')
      .filter((title) => /^[1-5]\. /.test(title));

    expect(numbered.map((title) => title.slice(0, 2))).toEqual(['1.', '2.', '3.', '4.', '5.']);
  });

  it('give every reason a self-check', () => {
    const checks = nodesOf(post.content).filter(({ type, text }) => type === 'text' && text === 'Check:');

    expect(checks).toHaveLength(5);
  });

  it('link once, to the audit page, as the only call to action', () => {
    const links = nodesOf(post.content).filter(({ type }) => type === 'link');

    expect(links.map(({ fields }) => fields?.url)).toEqual([AUDIT_CTA.href]);
  });

  it('name the audit price the owner set', () => {
    expect(textOf(post.content)).toContain('we record a {{auditPrice}} website audit');
  });

  it('speak as the business, never as a staff', () => {
    expect(textOf(post.content)).not.toMatch(/\bour (team|designers|developers|staff)\b|\bone of us\b/i);
  });

  it('keep the place out of the title and in the body', () => {
    expect({
      title: /Triangle|Raleigh|Wake Forest/.test(post.title),
      body: textOf(post.content).includes('Triangle'),
    }).toEqual({
      title: false,
      body: true,
    });
  });

  /**
   * The second article is the owner's own: written and published in the
   * admin on 2026-11-15 and mirrored here as launch copy, so a new database
   * starts with it. The tests pin what the live article is, not its prose,
   * and none of the first article's agreed limits apply to it.
   */
  describe('the accessibility article', () => {
    const accessibility = postAt(1);

    it('carries the title the owner gave it', () => {
      expect(accessibility.title).toBe('An Accessible Website Is One More Customers Can Use');
    });

    it('is published, dated the day the owner published it', () => {
      expect({ status: accessibility._status, day: formatDate(accessibility.publishedAt) }).toEqual({
        status: 'published',
        day: 'November 15, 2026',
      });
    });

    it('has no category and no hero image, as on the live site', () => {
      expect({ categories: accessibility.categories, heroImage: accessibility.heroImage }).toEqual({
        categories: [],
        heroImage: undefined,
      });
    });

    // Their sentence names the business without ", LLC", and the seed adds none to wording that is the
    // owner's own (2026-11-22).
    it('names the business as the owner wrote it, in the excerpt', () => {
      expect(accessibility.excerpt).toContain(' At Brave New Org we build our own site, ');
    });

    // The article opened with the excerpt's two paragraphs, which the page prints above it. The owner took
    // them out of the article on 2026-11-23.
    it('opens with its first heading, not with the excerpt a second time', () => {
      expect({
        opening: nodesOf(accessibility.content).at(0),
        repeatsTheExcerpt: textOf(accessibility.content).includes(accessibility.excerpt.split('\n')[0] ?? ''),
      }).toMatchObject({
        opening: { type: 'heading', tag: 'h2', children: [{ text: "The customers you can't see leaving" }] },
        repeatsTheExcerpt: false,
      });
    });

    // The seed held a shorter title and the description on one line (2026-11-19). The owner asked for the
    // live site's own (2026-11-26): the title in full and the description with the line break they typed.
    it("carries the owner's search title and description, as the live site has them", () => {
      expect(accessibility.meta).toEqual({
        title: 'Why an accessible website matters to your customers',
        description:
          'Many businesses hear "accessibility" and think of a legal checkbox.\nAn accessible website helps people see the screen, use a mouse, or hear a video.',
      });
    });

    // No link states a tab: the three sources are outside links and open a new one, the audit page is this site.
    it('cites its three sources, then links the audit page, by address alone', () => {
      const links = nodesOf(accessibility.content).filter(({ type }) => type === 'link');

      expect(links.map(({ fields }) => fields)).toEqual([
        {
          linkType: 'custom',
          url: 'https://www.cdc.gov/ncbddd/disabilityandhealth/features/kf-adult-prevalence-disabilities.html',
        },
        { linkType: 'custom', url: 'https://webaim.org/projects/million/' },
        {
          linkType: 'custom',
          url: 'https://www.adatitleiii.com/2026/03/federal-court-website-accessibility-lawsuit-filings-bounce-back-in-2025/',
        },
        { linkType: 'custom', url: 'https://braveneworg.com/audit' },
      ]);
    });

    it('lists the six things braveneworg.com does', () => {
      const items = nodesOf(accessibility.content).filter(({ type }) => type === 'listitem');

      expect(items.map(({ children }) => children?.[0]?.text)).toEqual([
        'A "Skip to content" link.',
        'One clear heading outline per page.',
        'Everything works from the keyboard.',
        'Contrast we measured.',
        'Motion that respects your settings.',
        'Real phone and email links.',
      ]);
    });

    it('sets the elements and CSS features it names as code', () => {
      const coded = nodesOf(accessibility.content).filter(({ format }) => format === 16);

      expect(coded.map(({ text }) => text)).toEqual([
        '<button>',
        '<a>',
        '<h1>',
        'lang',
        ':focus-visible',
        'prefers-reduced-motion',
      ]);
    });
  });

  /**
   * The third and fourth articles are the owner's own as well: written and
   * published in the admin on 2026-11-23 and mirrored here the same day,
   * copied by a script, not retyped. The tests pin what each live article
   * is, not its prose.
   */
  describe('the maintenance article', () => {
    const maintenance = postAt(2);

    it('carries the title the owner gave it', () => {
      expect(maintenance.title).toBe("Your Website Isn't Finished at Launch: Why Updates and Backups Matter");
    });

    it('is published, dated as the owner dated it', () => {
      expect({ status: maintenance._status, day: formatDate(maintenance.publishedAt) }).toEqual({
        status: 'published',
        day: 'November 22, 2026',
      });
    });

    it('has no category and no hero image, as on the live site', () => {
      expect({ categories: maintenance.categories, heroImage: maintenance.heroImage }).toEqual({
        categories: [],
        heroImage: undefined,
      });
    });

    it("carries the owner's search title and description, as they typed them", () => {
      expect(maintenance.meta).toEqual({
        title: 'Your Website at Launch: Why Updates and Backups Matter',
        description:
          'Launching a website feels like the finish line. From the day your site goes live, the software it runs on ages, and new security flaws surface',
      });
    });

    it('names the business as the owner wrote it, in the excerpt', () => {
      expect(maintenance.excerpt).toContain('\n\nAt Brave New Org, we treat maintenance as part of the job, ');
    });

    it('links GitHub’s page on Dependabot, by address alone', () => {
      const links = nodesOf(maintenance.content).filter(({ type }) => type === 'link');

      expect(links.map(({ fields }) => fields)).toEqual([
        {
          linkType: 'custom',
          url: 'https://docs.github.com/en/code-security/concepts/supply-chain-security/dependabot-security-updates',
        },
      ]);
    });

    it('opens each list item with its point in bold', () => {
      const items = nodesOf(maintenance.content).filter(({ type }) => type === 'listitem');

      expect(items.map(({ children }) => children?.[0])).toMatchObject([
        { text: 'It watches.', format: 1 },
        { text: 'It proposes the fix.', format: 1 },
        { text: 'It keeps things current.', format: 1 },
        { text: 'Your media.', format: 1 },
        { text: 'Your data.', format: 1 },
        { text: 'Your website itself.', format: 1 },
      ]);
    });
  });

  describe('the local search article', () => {
    const localSearch = postAt(3);

    it('carries the title the owner gave it', () => {
      expect(localSearch.title).toBe('How We Get Your Business Found in Local Search and Beyond');
    });

    it('is published, dated as the owner dated it', () => {
      expect({ status: localSearch._status, day: formatDate(localSearch.publishedAt) }).toEqual({
        status: 'published',
        day: 'November 23, 2026',
      });
    });

    it('has no category and no hero image, as on the live site', () => {
      expect({ categories: localSearch.categories, heroImage: localSearch.heroImage }).toEqual({
        categories: [],
        heroImage: undefined,
      });
    });

    it("carries the owner's search title and description, as they typed them", () => {
      expect(localSearch.meta).toEqual({
        title: 'How We Get Your Business Found in Local Search and Beyond',
        description:
          'A website only earns its keep when the people looking for you can find it. Local SEO helps that happen.',
      });
    });

    it('names the business as the owner wrote it, in the excerpt', () => {
      expect(localSearch.excerpt).toContain('\n\nAt Brave New Org, search visibility is part of how we build ');
    });

    // The audit page is linked by its full address, as the owner typed it: it names this site, so it is not an
    // outside link.
    it('cites its three sources, then links the audit page, by address alone', () => {
      const links = nodesOf(localSearch.content).filter(({ type }) => type === 'link');

      expect(links.map(({ fields }) => fields)).toEqual([
        { linkType: 'custom', url: 'https://web.dev/articles/defining-core-web-vitals-thresholds' },
        { linkType: 'custom', url: 'https://support.google.com/business/answer/7091?hl=en' },
        { linkType: 'custom', url: 'https://developers.google.com/search/docs/fundamentals/ai-optimization-guide' },
        { linkType: 'custom', url: 'https://www.braveneworg.com/audit' },
      ]);
    });

    it('walks through the work under six headings', () => {
      const headings = nodesOf(localSearch.content).filter(({ type }) => type === 'heading');

      expect(headings.map(({ children }) => children?.[0]?.text)).toEqual([
        'First, a site search engines can read',
        'Then, the local signals',
        'Content that answers what customers ask',
        'Beyond the map',
        "Knowing whether it's working",
        'What to expect',
      ]);
    });
  });

  // The editor leaves a non-breaking space beside a link or a bold run. The seed writes ordinary spaces, as it
  // does for the towns.
  it('hold no non-breaking space', () => {
    expect(posts.filter(({ content, excerpt }) => `${excerpt}${textOf(content)}`.includes('\u00A0'))).toEqual([]);
  });
});

/**
 * What a search result shows of each page: a title of about 60 characters
 * before it is cut off, and a description of one or two sentences. The
 * layout closes every title but the home page's with the business name.
 */
describe('what a search result shows', () => {
  const TITLE_SUFFIX = ' | Brave New Org, LLC';
  const TITLE_LIMIT = 60;
  const DESCRIPTION_LENGTH = { min: 70, max: 160 };

  const searchTitle = ({ title, meta }: { title: string; meta?: { title?: string | null } }): string =>
    `${meta?.title || title}${TITLE_SUFFIX}`;

  const tooLong = (docs: { title: string; meta?: { title?: string | null } }[]): string[] =>
    docs.map(searchTitle).filter((title) => title.length > TITLE_LIMIT);

  const pages = buildPages(fakeRefs());
  const posts = buildPosts({ categories: ids(['for-owners']) });

  it.each(pages.map(({ slug, meta }) => ({ slug, description: meta?.description ?? '' })))(
    'describes the $slug page in a sentence or two',
    ({ description }) => {
      expect({
        longEnough: description.length >= DESCRIPTION_LENGTH.min,
        shortEnough: description.length <= DESCRIPTION_LENGTH.max,
      }).toEqual({ longEnough: true, shortEnough: true });
    }
  );

  it('gives no two pages the same description', () => {
    const descriptions = pages.map(({ meta }) => meta?.description);

    expect(new Set(descriptions).size).toBe(descriptions.length);
  });

  it('titles every package within what a result shows', () => {
    expect(tooLong(serviceSeeds)).toEqual([]);
  });

  // "Rebuild" and "Launch Site" are this business's names for its packages; nobody searches for them.
  it('titles every package with the word people search for', () => {
    expect(serviceSeeds.filter((seed) => !/website/i.test(searchTitle(seed))).map(({ slug }) => slug)).toEqual([]);
  });

  // An article's search title is the live site's, never one shortened here (owner, 2026-11-26). With the
  // business name after it each of the four runs past what a result shows (64, 72, 75 and 78 characters),
  // and stays that way until the owner shortens it in the admin. The first has none of its own, so it is
  // the headline.
  it('titles every article as the live site does, though each runs past what a result shows', () => {
    expect(tooLong(posts)).toEqual([
      'Why your website loses customers on a phone | Brave New Org, LLC',
      'Why an accessible website matters to your customers | Brave New Org, LLC',
      'Your Website at Launch: Why Updates and Backups Matter | Brave New Org, LLC',
      'How We Get Your Business Found in Local Search and Beyond | Brave New Org, LLC',
    ]);
  });

  // Without a description of its own a document is described by its summary, its excerpt or its intro.
  it('describes every package, case study, town and article within what a result shows', () => {
    const described = [
      ...serviceSeeds.map(({ slug, meta, summary }) => ({ slug, description: meta?.description || summary })),
      ...caseStudySeeds.map(({ slug, meta, summary }) => ({ slug, description: meta?.description || summary })),
      ...buildTowns({ caseStudies: ids(['north-carolina-pro-services']), media: mediaIds() }).map(
        ({ slug, meta, intro }) => ({ slug, description: meta?.description || intro || '' })
      ),
      ...posts.map(({ slug, meta, excerpt }) => ({ slug, description: meta?.description || excerpt })),
    ];

    expect(
      described
        .filter(
          ({ description }) =>
            description.length < DESCRIPTION_LENGTH.min || description.length > DESCRIPTION_LENGTH.max
        )
        .map(({ slug, description }) => `${slug}: ${description.length}`)
    ).toEqual([]);
  });

  // The accessibility article's description is the owner's, with the line break they typed in the admin.
  // That is what is stored; `buildMetadata` puts it on one line for the page's tag.
  it('keeps every description on one line, but for the one the owner typed on two', () => {
    const described = [...pages, ...serviceSeeds, ...posts].map(({ slug, meta }) => ({
      slug,
      description: meta?.description ?? '',
    }));

    expect(described.filter(({ description }) => description.includes('\n')).map(({ slug }) => slug)).toEqual([
      'an-accessible-website-is-one-more-customers-can-use',
    ]);
  });
});
