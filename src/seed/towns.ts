/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RequiredDataFromCollectionSlug } from 'payload';

import { bold, italic, type LexicalContent, link, paragraph, richText } from './lexical';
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
  headline: string;
  /** Under the headline. */
  intro: string;
  /** The heading over the town's own copy. */
  localHeading: string;
  localBody: LexicalContent;
  /** The page's title and description in a search result. */
  meta: { title: string; description: string };
  /** The town, then one of its neighborhoods. */
  photos: [TownPhoto, TownPhoto];
}

/** The audit page, linked from a town's copy. */
const auditPage = (label: string): ReturnType<typeof link> => link(label, '/audit');

// The six towns in the business plan, in its order. NCPS works in every one
// except Wake Forest, so those five pages carry it as local proof.
//
// The plan asks for "one page each … same structure, local proof where it
// exists" and gives no copy for any of them. Six pages that differed by the
// town's name alone read to a search engine as one page six times, so the
// owner asked for copy and photographs of each town (2026-11-19), and then
// rewrote every town in the admin: its headline, intro, heading, copy, and
// search title and description. What follows is the live site's, mirrored
// 2026-11-21 and copied by a script, not retyped. Each town's copy names
// local businesses whose websites do it well and says in bold that they are
// not this business's work. The photographs are from Wikimedia Commons, each
// credited in `media.ts`.
//
// Two things here are not as the owner typed them, and a re-seed writes them
// over the live site:
// - Chapel Hill's search title has no space after it.
// - The spaces around every link and every bold or italic run are ordinary
//   ones. The editor left non-breaking spaces there, 43 of them.
//
// Two more differed when the copy was mirrored and were put right on the
// live site as well, at the owner's request (2026-11-21). The audit page
// was an internal link in five towns' copy, which `RichText` draws as a link
// to "#"; it is linked by its path, here and there. Chapel Hill's "We can't
// take credit for any of them." was typed between two pairs of asterisks,
// which showed on the page; it is bold.
//
// The seventeen links to other businesses' websites state an address and
// nothing else. The live nodes still hold the editor's old "Open in new
// tab" answer, which nothing reads: an outside link opens a new tab because
// of where it goes (`isOutsideLink`).
//
// Wake Forest's copy names the business without ", LLC", as the owner wrote
// it. The seed carried the legal name there from 2026-11-21 until the owner
// ruled that their own wording is mirrored as it stands (2026-11-22;
// `scripts/legal-name.spec.ts`).
const TOWNS: TownCopy[] = [
  {
    name: 'Wake Forest',
    slug: 'wake-forest',
    ncps: false,
    headline: 'Websites that bring Wake Forest service businesses more calls.',
    intro:
      'Web design for Wake Forest service businesses by Michaux Kelley, a senior engineer who works here: fast, mobile-first, accessible websites that turn searches into calls.',
    localHeading: 'Web design in Wake Forest, NC',
    localBody: richText(
      paragraph(
        'Brave New Org is based in Wake Forest, so this is the town we know best: the shops along South White Street, the practices off Rogers Road, the trades working out of Heritage and along Capital Boulevard. We endeavor to build fast, mobile-first websites for the service businesses here, the kind that turn a search on a phone into a call.'
      ),
      paragraph(
        'The local standard for websites is already high. ',
        link('Longleaf Dentistry', 'https://www.longleafdentistry.com/'),
        ' opens with one photo of the office, one line and one button to schedule online, and nothing else gets in the way. ',
        link('Joy of Orthodontics', 'https://joyoforthodontics.com/'),
        ' puts its review count right under a smiling face, so trust arrives before the scroll. ',
        link('Page 158 Books', 'https://www.page158books.com/'),
        ' leads with events, hours and a phone number, which is what a neighbor wants from a bookstore. ',
        bold("We didn't build any of these."),
        " We're glad they're here, and they're the mark we aim for and hold ourselves to on every Wake Forest website we deliver."
      ),
      paragraph(
        'Want to know how your site compares? ',
        auditPage('Request a website audit'),
        " and we'll send a recorded walkthrough within two business days."
      )
    ),
    meta: {
      title: 'Web Application Design and Development in Wake Forest, NC',
      description:
        'Fast, mobile-first websites for Wake Forest service businesses by Michaux Kelley, a senior engineer who lives here. Request a website audit today',
    },
    photos: [
      { filename: 'wake-forest-south-white-street.webp', caption: 'South White Street, downtown Wake Forest' },
      { filename: 'wake-forest-historic-district.webp', caption: 'The South Brick House, Wake Forest' },
    ],
  },
  {
    name: 'Raleigh',
    slug: 'raleigh',
    ncps: true,
    headline: 'Websites that bring Raleigh service businesses more calls.',
    intro:
      'Web design for Raleigh service businesses: fast, mobile-first, accessible websites built to be found neighborhood by neighborhood, from Oakwood to Brier Creek.',
    localHeading: 'Raleigh website application design and development for local service businesses',
    localBody: richText(
      paragraph(
        'Raleigh homeowners have choices. From North Hills to Five Points to the neighborhoods inside the Beltline, most of them compare two or three companies on a phone before they call anyone. A Raleigh business website has a few seconds to say what you do, where you do it and how to book.'
      ),
      paragraph(
        link('Comfort Monster Heating & Air', 'https://comfortmonster.com/'),
        ' gets that first screen right: a headline that says who they are and where they work, with a Book Now button directly underneath. ',
        link('Hykal Homes', 'https://www.hykalhomes.com/'),
        ' does the same for design-build with one calm sentence and an invitation to talk. ',
        bold('Neither is our work'),
        '. Both ',
        italic('show what clear looks like, and clarity is the first thing we deliver,'),
        ' paired with pages that load in under two seconds, work with a screen reader and show up in local search.'
      ),
      paragraph(
        'If your site makes customers hunt for the phone number, ',
        auditPage('request a website audit'),
        ". We'll show you what a Raleigh customer sees."
      )
    ),
    meta: {
      title: 'Raleigh Local Website Application Design and Development',
      description:
        'Websites that bring Raleigh service businesses more calls: fast on a phone, accessible, easy to find on Google. Request a website audit today.',
    },
    photos: [
      { filename: 'raleigh-skyline.webp', caption: 'Downtown Raleigh, from Dorothea Dix Park' },
      { filename: 'raleigh-historic-oakwood.webp', caption: 'Historic Oakwood, Raleigh' },
    ],
  },
  {
    name: 'Durham',
    slug: 'durham',
    ncps: true,
    headline: 'Websites that bring Durham service businesses more calls.',
    intro:
      'Web design for Durham service businesses: fast, mobile-first, accessible websites for the Bull City, built by Michaux Kelley, a senior engineer in Wake Forest.',
    localHeading: 'Website application design and development in Durham, NC',
    localBody: richText(
      paragraph(
        'Durham rewards businesses that say plainly what they do. From Ninth Street to Brightleaf Square to Hope Valley, people here look past polish for proof. A Durham website should work the same way: quick to load, direct, and full of real work.'
      ),
      paragraph(
        link('BuildSense', 'https://www.buildsense.com/'),
        ' states its business in a single headline and lets a photograph of a finished house do the rest. ',
        link('Bright Leaf Landscaping', 'https://www.brightleaflandscaping.com/'),
        ' keeps its phone number and a contact button at the very top of the page, where a thumb can reach them, and it loads fast on a phone. ',
        link('Trinity Design/Build', 'https://www.trinitydesignbuild.com/'),
        ' leads with photographs of its own projects. ',
        bold('These sites belong to those businesses and the people who made them; we had no part in building them.'),
        ' We point to them because ',
        italic('they set the level we work at'),
        ': plain-spoken, fast, and useful to the person on the other end of the website.'
      ),
      paragraph(
        'We build to that level for Durham trades, practices and professional firms. Requesting a website audit is the first step towards improving your business, attracting new clients, and keeping them.'
      )
    ),
    meta: {
      title: 'Durham, NC Website Application Design and Development',
      description:
        'Custom web design for Durham trades, practices and firms. Quick to load, clear about what you do, built to be found. Request a website audit today.',
    },
    photos: [
      { filename: 'durham-american-tobacco-campus.webp', caption: 'American Tobacco Campus, downtown Durham' },
      { filename: 'durham-ninth-street.webp', caption: 'Ninth Street, Durham' },
    ],
  },
  {
    name: 'Cary',
    slug: 'cary',
    ncps: true,
    headline: 'Websites that bring Cary service businesses more calls.',
    intro:
      'Web development and design for Cary service businesses: fast, mobile-first, accessible websites that get found on Google Maps and work on every phone.',
    localHeading: 'Website application design and development in Cary, NC',
    localBody: richText(
      paragraph(
        'Cary runs on referrals and reputation. A neighbor in Preston or MacGregor Downs recommends a remodeler, and the next thing that happens is a search and a tap. What loads on that phone, on Chatham Street or anywhere else in town, decides whether the call gets made.'
      ),
      paragraph(
        link('Noble Renovation', 'https://www.noblerenovation.com/'),
        " is the strongest example we've found in the Triangle. Its headline names the service and the towns it covers, two buttons sit right below, and when we tested it the main content appeared in about a second on a simulated mid-range phone. ",
        link('Sam General Landscaping', 'https://samgenerallandscaping.com/'),
        ' pairs a free-estimate button with a call button and its Google rating, so the next step is never in doubt. ',
        link('Bost Custom Homes', 'https://www.bosthomes.com/'),
        ' shows how restraint can sell at the high end. ',
        bold('We admire all three and built none of them.'),
        " They're the ",
        italic('standard we design toward'),
        ', and the one we deliver at a flexible, published price.'
      ),
      paragraph(
        'To see how your site performs for a Cary customer, ',
        auditPage('request a website audit'),
        " and we'll deliver a 5-minute video analyzing your site for SEO gaps, vulnerabilities, and other improvements that retain and drive clients to your business."
      )
    ),
    meta: {
      title: 'Website Application Design and Development in Cary, NC',
      description:
        'Website design and development for Cary service businesses, from Chatham Street to Preston. Flexible prices, fast mobile pages.',
    },
    photos: [
      { filename: 'cary-downtown-park.webp', caption: 'Downtown Cary Park' },
      { filename: 'cary-arts-center.webp', caption: 'The Cary Arts Center, downtown Cary' },
    ],
  },
  {
    name: 'Apex',
    slug: 'apex',
    ncps: true,
    headline: 'Websites and applications that bring Apex service businesses more calls.',
    intro:
      "Web design for Apex service businesses: fast, mobile-first, accessible websites that win the first call from a new neighbor's search.",
    localHeading: 'Website application design and development for small and medium businesses in Apex, NC',
    localBody: richText(
      paragraph(
        'Apex calls itself the Peak of Good Living, and Salem Street on a Saturday makes the case. The businesses here are small, busy and well loved, and their websites should save customers time, not spend it.'
      ),
      paragraph(
        link('Wake Remodeling', 'https://wakeremodeling.com/'),
        ', right on North Salem Street, is the one we point people to. A phone number across the top, a headline that names the towns served, one button to request a consultation, a Google rating beside it, and a pricing page in the menu. It was also one of the fastest sites we tested in the Triangle. ',
        link('The Provincial', 'https://www.theprovincialapex.com/'),
        ' takes the opposite approach, quiet and nearly empty, and loads nearly as quickly. ',
        link('Apex Outfitter', 'https://www.apexoutfitter.com/'),
        ' greets you with the shop floor and a button for directions. ',
        bold('None of these are ours.'),
        ' ',
        italic("They're good neighbors doing the web well"),
        ", and they're representative of the type of ",
        italic('quality we promise'),
        ' our own Apex clients.'
      ),
      paragraph(auditPage('Request a website audit'), ' today.')
    ),
    meta: {
      title: 'Website Design for Small and Medium Businesses in Apex, NC',
      description:
        'Small and medium business web design in Apex, NC. Fast, accessible sites with flexible pricing and a care plan that keeps them running.',
    },
    photos: [
      { filename: 'apex-salem-street.webp', caption: 'Salem Street, downtown Apex' },
      { filename: 'apex-historic-district.webp', caption: 'A house on South Salem Street, Apex' },
    ],
  },
  {
    name: 'Chapel Hill',
    slug: 'chapel-hill',
    ncps: true,
    headline: 'Websites and applications that bring Chapel Hill service businesses more calls.',
    intro:
      "Web application design and development for Chapel Hill service businesses: fast, mobile-first, accessible websites that answer a newcomer's search with a number to tap.",
    localHeading: 'Web application design and development in Chapel Hill, NC',
    localBody: richText(
      paragraph(
        "Chapel Hill customers read closely. Along Franklin Street, in Southern Village and Meadowmont, and over the line in Carrboro, people expect a business to be thoughtful, and they notice when its website isn't."
      ),
      paragraph(
        link('Will Johnson Building Company', 'https://www.willjohnsonbuilding.com/'),
        ' opens with a single photograph and an invitation to start a project, and it has a page that says exactly where it builds. It was among the fastest sites we tested. ',
        link('Lantern', 'https://www.lanternrestaurant.com/'),
        ' fits everything a diner needs onto one screen: the food, the hours, the phone number and a way to reserve. ',
        link('Flyleaf Books', 'https://www.flyleafbooks.com/'),
        " puts its events calendar and store hours first, because that's what its readers come for. ",
        bold("We can't take credit for any of them."),
        ' We can say ',
        italic("they're what good looks like here"),
        ', and that every site we deliver for a Chapel Hill business is built to stand beside them.'
      ),
      paragraph(auditPage('Request a website audit'))
    ),
    meta: {
      title: 'Chapel Hill Website Application Design & Development',
      description:
        'Web app design and development for Chapel Hill and Carrboro businesses. mobile-first, accessible, built to rank locally. Request a website audit.',
    },
    photos: [
      { filename: 'chapel-hill-franklin-street.webp', caption: 'Franklin Street, downtown Chapel Hill' },
      { filename: 'chapel-hill-southern-village.webp', caption: 'Southern Village, Chapel Hill' },
    ],
  },
];

export const buildTowns = ({ caseStudies, media }: { caseStudies: SeedIds; media: SeedIds }): TownSeed[] =>
  TOWNS.map(({ name, slug, ncps, headline, intro, localHeading, localBody, meta, photos }) => ({
    name,
    slug,
    headline,
    intro,
    localHeading,
    localBody,
    meta,
    photos: photos.map(({ filename, caption }) => ({
      image: idsFor(media, 'media', [filename])[0] ?? '',
      caption,
    })),
    caseStudies: ncps ? idsFor(caseStudies, 'case-studies', [NCPS]) : [],
    _status: 'published',
  }));
