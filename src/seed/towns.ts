import type { RequiredDataFromCollectionSlug } from 'payload';

import { paragraphs } from './lexical';
import { idsFor, type SeedIds } from './refs';

export type TownSeed = RequiredDataFromCollectionSlug<'towns'>;

const NCPS = 'north-carolina-pro-services';

/** A photograph of a town: the file in `src/seed/media/` and the place it shows. */
interface TownPhoto {
  filename: string;
  caption: string;
}

interface TownCopy {
  name: string;
  slug: string;
  /** NCPS works in the town, so its page carries the case study as local proof. */
  ncps: boolean;
  /** Under the headline, and the page's description in a search result. */
  intro: string;
  /** The heading over the town's own copy: two places its customers would name. */
  localHeading: string;
  localBody: string[];
  /** The town, then one of its neighborhoods. */
  photos: [TownPhoto, TownPhoto];
}

// The six towns in the business plan, in its order. NCPS works in every one
// except Wake Forest, so those five pages carry it as local proof.
//
// The plan asks for "one page each … same structure, local proof where it
// exists" and gives no copy for any of them. Six pages that differed by the
// town's name alone read to a search engine as one page six times, so the
// owner asked for copy and photographs of each town (2026-11-19). What each
// says of its town is public record (its streets, its neighborhoods, its
// history); what it says of the business is the plan's four outcomes and the
// NCPS case study. The wording is the owner's to change in the admin, and to
// mirror back here. The photographs are from Wikimedia Commons, each credited
// in `media.ts`.
const TOWNS: TownCopy[] = [
  {
    name: 'Wake Forest',
    slug: 'wake-forest',
    ncps: false,
    intro:
      'Web design for Wake Forest service businesses, from a senior engineer who works here: fast, mobile-first, accessible websites that turn searches into calls.',
    localHeading: 'From South White Street to Heritage',
    localBody: [
      'Wake Forest is where we work. Downtown is a few blocks of brick storefronts along South White Street, a short walk from the campus the college left behind when it moved to Winston-Salem. Most of the town lives beyond it, in neighborhoods like Heritage, Traditions and Holding Village, and finds a roofer, a dentist or a landscaper the same way: on a phone, on Google.',
      'That search shows a handful of businesses, and the website decides which one gets the call. We build yours to load in under two seconds on a phone, to work for customers with disabilities, and to show up when someone nearby searches for what you do. Brave New Org, LLC is based here, so the business behind your website is a neighbor.',
    ],
    photos: [
      { filename: 'wake-forest-south-white-street.webp', caption: 'South White Street, downtown Wake Forest' },
      { filename: 'wake-forest-historic-district.webp', caption: 'The South Brick House, Wake Forest' },
    ],
  },
  {
    name: 'Raleigh',
    slug: 'raleigh',
    ncps: true,
    intro:
      'Web design for Raleigh service businesses: fast, mobile-first, accessible websites built to be found neighborhood by neighborhood, from Oakwood to Brier Creek.',
    localHeading: 'From Oakwood to Brier Creek',
    localBody: [
      'Raleigh is big enough that nobody searches for the whole of it. A homeowner in Historic Oakwood, Five Points or North Hills looks for an electrician near them, and the business whose website says plainly what it does and which parts of the city it covers is the one that reads as local.',
      'North Carolina Pro Services takes renovation jobs across Raleigh from a website with a quote button and a call button in the first screen. We build for Raleigh businesses the same way, from just up Capital Boulevard in Wake Forest: what you do and which parts of the city you cover in plain words, and a phone number that is a button.',
    ],
    photos: [
      { filename: 'raleigh-skyline.webp', caption: 'Downtown Raleigh, from Dorothea Dix Park' },
      { filename: 'raleigh-historic-oakwood.webp', caption: 'Historic Oakwood, Raleigh' },
    ],
  },
  {
    name: 'Durham',
    slug: 'durham',
    ncps: true,
    intro:
      'Web design for Durham service businesses: fast, mobile-first, accessible websites for the Bull City, built by a senior engineer in Wake Forest.',
    localHeading: 'From Ninth Street to Southpoint',
    localBody: [
      'Durham rebuilt itself out of its own brick. The tobacco warehouses downtown are offices, restaurants and apartments now, and the neighborhoods around them, Trinity Park, Old West Durham and Hope Valley among them, are full of older houses that need roofers, electricians and remodelers.',
      'Their owners look a business up on a phone before they call it. We build Durham service businesses a website that loads in under two seconds on that phone, puts the call and quote buttons where a thumb finds them, and tells Google which parts of the Bull City you cover.',
    ],
    photos: [
      { filename: 'durham-american-tobacco-campus.webp', caption: 'American Tobacco Campus, downtown Durham' },
      { filename: 'durham-ninth-street.webp', caption: 'Ninth Street, Durham' },
    ],
  },
  {
    name: 'Cary',
    slug: 'cary',
    ncps: true,
    intro:
      'Web design for Cary service businesses: fast, mobile-first, accessible websites that get found on Google Maps and work on every phone.',
    localHeading: 'From Academy Street to Amberly',
    localBody: [
      'Cary grew west. Downtown, around Academy Street and the new Downtown Cary Park, is the old center of town. Most households are in planned neighborhoods like Preston, Lochmere and Amberly, some of them miles from it.',
      'A business here is rarely found by someone walking past. It is found on Google Maps by someone in one of those neighborhoods, who then opens the website on a phone. We build that website to load fast, to say in the first screen what you do and how to reach you, and to work for every customer, including the ones who use a screen reader or larger text.',
    ],
    photos: [
      { filename: 'cary-downtown-park.webp', caption: 'Downtown Cary Park' },
      { filename: 'cary-arts-center.webp', caption: 'The Cary Arts Center, downtown Cary' },
    ],
  },
  {
    name: 'Apex',
    slug: 'apex',
    ncps: true,
    intro:
      "Web design for Apex service businesses: fast, mobile-first, accessible websites that win the first call from a new neighbor's search.",
    localHeading: 'From Salem Street to Sweetwater',
    localBody: [
      'Apex calls itself the Peak of Good Living, and Salem Street, with its depot and its row of storefronts, still looks like the railroad town it was. Around it Apex has grown quickly, into neighborhoods like Scotts Mill, Bella Casa and Sweetwater.',
      "New households need everything at once: a plumber, a pediatric dentist, someone to fence the yard. They have no neighbor's recommendation yet, so they search, and the business with a clear, fast website gets the first call. That is the website we build.",
    ],
    photos: [
      { filename: 'apex-salem-street.webp', caption: 'Salem Street, downtown Apex' },
      { filename: 'apex-historic-district.webp', caption: 'A house on South Salem Street, Apex' },
    ],
  },
  {
    name: 'Chapel Hill',
    slug: 'chapel-hill',
    ncps: true,
    intro:
      "Web design for Chapel Hill service businesses: fast, mobile-first, accessible websites that answer a newcomer's search with a number to tap.",
    localHeading: 'From Franklin Street to Southern Village',
    localBody: [
      "Chapel Hill keeps the university's calendar, and Franklin Street is where the town and the campus meet. The households that hire a contractor or book a dentist are mostly elsewhere: in Southern Village, in Meadowmont and on the older streets off Franklin.",
      'A university town has new arrivals every year, and they find a business the way newcomers do, by searching. We build Chapel Hill service businesses a website that answers that search: what you do, where you work and a number to tap, on a page that loads in under two seconds.',
    ],
    photos: [
      { filename: 'chapel-hill-franklin-street.webp', caption: 'Franklin Street, downtown Chapel Hill' },
      { filename: 'chapel-hill-southern-village.webp', caption: 'Southern Village, Chapel Hill' },
    ],
  },
];

export const buildTowns = ({ caseStudies, media }: { caseStudies: SeedIds; media: SeedIds }): TownSeed[] =>
  TOWNS.map(({ name, slug, ncps, intro, localHeading, localBody, photos }) => ({
    name,
    slug,
    headline: `Websites that bring ${name} service businesses more calls.`,
    intro,
    localHeading,
    localBody: paragraphs(...localBody),
    photos: photos.map(({ filename, caption }) => ({
      image: idsFor(media, 'media', [filename])[0] ?? '',
      caption,
    })),
    caseStudies: ncps ? idsFor(caseStudies, 'case-studies', [NCPS]) : [],
    _status: 'published',
  }));
