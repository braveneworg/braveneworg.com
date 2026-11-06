import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { caseStudySeeds } from './case-studies';
import { footerSeed } from './footer';
import { headerSeed } from './header';
import { buildPages, type SeedRefs } from './pages';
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
    price: 'Free for outreach; $250 when requested',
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

const PLAN_ADD_ONS = [
  { name: 'Online booking', price: '$750' },
  { name: 'Stripe payments or deposits', price: '$1,200' },
  { name: 'Light e-commerce under 50 products', price: '$2,500' },
  { name: 'Professional copywriting and photography through partners', price: 'pass-through plus 15%' },
  { name: 'Additional service-area pages', price: '$300 each' },
];

/**
 * The plan's pricing table prices the audit "Free for outreach; $250 when
 * requested", but its website section gives the public site the CTA "Get a
 * free website audit." The site is the outreach funnel, so its audit card says
 * what its CTA says; the $250 paid audit stays a proposal price.
 */
const SITE_AUDIT = { price: 'Free', startingPrice: 0, cta: 'CTA: "Get a free website audit."' } as const;

const TOWNS = ['Wake Forest', 'Raleigh', 'Durham', 'Cary', 'Apex', 'Chapel Hill'];

const businessPlan = readFileSync(join(import.meta.dirname, '../../brave-new-org-business-plan.md'), 'utf-8');

const planRow = (title: string): string =>
  businessPlan.split('\n').find((line) => line.startsWith(`| ${title} `)) ?? '';

const fakeRefs = (): SeedRefs => {
  const ids = (slugs: string[]): Map<string, string> => new Map(slugs.map((slug) => [slug, `${slug}-id`]));

  return {
    services: ids(serviceSeeds.map(({ slug }) => slug)),
    caseStudies: ids(caseStudySeeds.map(({ slug }) => slug)),
    towns: ids(buildTowns({ caseStudies: ids(['north-carolina-pro-services']) }).map(({ slug }) => slug)),
  };
};

describe('the business-plan constants', () => {
  it.each(Object.values(PLAN))('$title matches its row in the plan', ({ title, price, timeline }) => {
    expect(planRow(title)).toEqual(expect.stringContaining(`| ${price}`));
    expect(planRow(title)).toEqual(expect.stringContaining(`| ${timeline}`));
  });

  it('gives the public site a free audit in its home-page CTA', () => {
    expect(planRow('Home')).toEqual(expect.stringContaining(SITE_AUDIT.cta));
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

  it('prices every service exactly as the plan does, with the audit as free as the CTA says', () => {
    expect(serviceSeeds.map(({ slug, title, price, timeline }) => ({ slug, title, price, timeline }))).toEqual(
      Object.entries({ ...PLAN, 'website-audit': { ...PLAN['website-audit'], price: SITE_AUDIT.price } }).map(
        ([slug, row]) => ({ slug, ...row })
      )
    );
  });

  it('records the starting price of each fixed-price product in dollars', () => {
    expect(serviceSeeds.map(({ startingPrice }) => startingPrice)).toEqual([
      SITE_AUDIT.startingPrice,
      4500,
      8500,
      14000,
      149,
    ]);
  });

  it('leaves who each package is for to the owner, as the plan does not say', () => {
    expect(serviceSeeds.filter(({ whoFor }) => whoFor)).toEqual([]);
  });

  it('splits the Care Plan into its Essential and Plus tiers', () => {
    expect(serviceSeeds.find(({ slug }) => slug === 'care-plan')?.tiers).toEqual([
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

describe('town seeds', () => {
  const towns = buildTowns({ caseStudies: new Map([['north-carolina-pro-services', 'ncps-id']]) });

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
});

describe('case-study seeds', () => {
  const [ncps] = caseStudySeeds;

  it('seed NCPS as the flagship', () => {
    expect({ slug: ncps?.slug, client: ncps?.client, website: ncps?.website }).toEqual({
      slug: 'north-carolina-pro-services',
      client: 'North Carolina Pro Services',
      website: 'https://ncpsweb.com',
    });
  });

  // Metrics and the owner quote are pending from the client. Nothing is
  // invented to fill them.
  it('leave metrics and testimonials empty until the client supplies them', () => {
    expect({ metrics: ncps?.metrics, testimonials: ncps?.testimonials }).toEqual({ metrics: [], testimonials: [] });
  });
});

describe('page seeds', () => {
  const pages = buildPages(fakeRefs());

  it('seed the home, services, work, about, audit, privacy and terms pages', () => {
    expect(pages.map(({ slug }) => slug)).toEqual(['home', 'services', 'work', 'about', 'audit', 'privacy', 'terms']);
  });

  it('give every page at least one layout block', () => {
    expect(pages.every(({ layout }) => layout.length > 0)).toBe(true);
  });

  it('lead the home page with the plan headline and audit CTA', () => {
    const hero = pages.find(({ slug }) => slug === 'home')?.layout[0];

    expect(hero).toMatchObject({
      blockType: 'hero',
      heading: 'Websites that bring Triangle service businesses more calls.',
      primaryCta: { label: 'Get a free website audit', href: '/audit' },
    });
  });

  it('show the three featured packages on the home page', () => {
    const grid = pages
      .find(({ slug }) => slug === 'home')
      ?.layout.find(({ blockType }) => blockType === 'packagesGrid');

    expect(grid).toMatchObject({ services: ['launch-site-id', 'rebuild-id', 'growth-site-id'] });
  });

  it('show every service on the services page', () => {
    const grid = pages
      .find(({ slug }) => slug === 'services')
      ?.layout.find(({ blockType }) => blockType === 'packagesGrid');

    expect(grid).toMatchObject({ services: serviceSeeds.map(({ slug }) => `${slug}-id`) });
  });

  it('refuse to build a page that names a document the seed did not create', () => {
    expect(() => buildPages({ ...fakeRefs(), services: new Map() })).toThrow('Seed has no services doc "launch-site"');
  });
});

describe('global seeds', () => {
  it('name the business and its home town', () => {
    expect(siteSettingsSeed).toMatchObject({ businessName: 'Brave New Org', locality: 'Wake Forest', region: 'NC' });
  });

  it('end the header with the audit CTA', () => {
    expect(headerSeed.cta).toEqual({ label: 'Get a free website audit', href: '/audit' });
  });

  it('link mkelley33.com from the footer only', () => {
    expect(
      [headerSeed.navItems, footerSeed.externalLinks].map((links) => JSON.stringify(links).includes('mkelley33'))
    ).toEqual([false, true]);
  });
});
