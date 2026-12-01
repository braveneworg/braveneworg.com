/* Copyright (c) 2026 Brave New Org, LLC. All rights reserved.
 * This file is the site's content, not code, and is not covered by the
 * Mozilla Public License 2.0. See NOTICE.md. */

import type { RequiredDataFromCollectionSlug } from 'payload';

import { idsFor, type SeedIds } from './refs';

export type CaseStudySeed = RequiredDataFromCollectionSlug<'case-studies'>;

const NCPS_SCREENSHOT = 'ncpsweb-phone-2026-11-30.png';
const MKELLEY33_SCREENSHOT = 'mkelley33-2026-11-30-phone.webp';
const FAKE_FOUR_SCREENSHOT = 'fakefourrecords-mobile-1.webp';

const NCPS_DESKTOP = 'ncpsweb-desktop-2026-11-30.webp';
const MKELLEY33_DESKTOP = 'mkelley33-2026-11-30-desktop.webp';
const FAKE_FOUR_DESKTOP = 'fakefourrecords-desktop-2.webp';

// From the business plan's "Case studies" section. Nothing here is invented:
// the before/after numbers and the owner quotes do not exist yet. Each hero
// image is the phone screenshot of the site; each desktop image is the
// screenshot of the same site shown beside the summary on the Work page. Those
// of ncpsweb.com and mkelley33.com are captures of the live sites
// (`media.ts`); the two of Fake Four are the owner's uploads.
//
// The order here is the order of the Work page, which lists case studies as
// they were written (owner, 2026-11-14): NCPS, the flagship the home page and
// the towns show, then mkelley33.com, then Fake Four. The other two were added at the owner's request (2026-11-14) so the
// Services and About heroes, which picture those sites, have a case study to
// link. Their copy is the plan's sentences plus what each site itself shows;
// the owner edits it in the admin and it is mirrored back here.
export const buildCaseStudies = ({ media }: { media: SeedIds }): CaseStudySeed[] => [
  {
    title: 'North Carolina Pro Services',
    slug: 'north-carolina-pro-services',
    client: 'North Carolina Pro Services',
    website: 'https://ncpsweb.com',
    summary:
      'A Triangle home renovation company serving Raleigh, Durham, Chapel Hill, Cary and Apex. Quote and call buttons above the fold, seven services, a four-step process and three featured projects.',
    // The summary is 191 characters, and a search result shows about 160.
    meta: {
      description:
        "A Triangle home renovation company's website: quote and call buttons above the fold, seven services, a four-step process and three featured projects.",
    },
    needs: 'Leads for remodeling jobs, and trust for high-ticket work.',
    built: [
      { item: 'Quote and call CTAs above the fold' },
      { item: 'Seven services' },
      { item: 'A four-step process' },
      { item: 'Three featured projects' },
      { item: 'Hours and service area in the footer' },
    ],
    // TODO: metrics and testimonial pending from client
    metrics: [],
    testimonials: [],
    heroImage: idsFor(media, 'media', [NCPS_SCREENSHOT])[0],
    desktopImage: idsFor(media, 'media', [NCPS_DESKTOP])[0],
    _status: 'published',
  },
  {
    title: 'mkelley33.com',
    slug: 'mkelley33',
    client: 'Michaux Kelley',
    website: 'https://mkelley33.com',
    summary:
      "The founder's own site for engineering work: a technical blog, services, a CV and a contact page. Every part of it is open source.",
    // TODO: what the site needed to do, in the owner's words.
    built: [
      { item: 'A technical blog with an RSS feed' },
      { item: 'A newsletter signup' },
      { item: 'Services, CV and contact pages' },
      { item: 'Open source, from the design to the tests' },
    ],
    // TODO: metrics pending from the owner
    metrics: [],
    testimonials: [],
    heroImage: idsFor(media, 'media', [MKELLEY33_SCREENSHOT])[0],
    desktopImage: idsFor(media, 'media', [MKELLEY33_DESKTOP])[0],
    _status: 'published',
  },
  {
    // The label's own name for itself; the plan calls the project Boudreaux for Fake Four Records. The address is
    // the staging site of the redesign (owner, 2026-11-10): the public site is still fakefourinc.com, and this
    // moves there with the About hero's link once the redesign launches.
    title: 'Fake Four Inc.',
    slug: 'fake-four-inc',
    client: 'Fake Four Inc.',
    website: 'https://fakefourrecords.com',
    summary:
      'An independent record label based in New Haven, CT. A redesign in progress: a music marketplace with payments, media delivery and accounts.',
    // TODO: what the label needed, in the owner's words.
    built: [
      { item: 'Music to play or download from the release art' },
      { item: 'Search across artists, releases and videos' },
      { item: 'A page for every artist' },
      { item: 'Payments and payouts through Stripe' },
      { item: 'Accounts' },
    ],
    // TODO: metrics and testimonial pending from client
    metrics: [],
    testimonials: [],
    heroImage: idsFor(media, 'media', [FAKE_FOUR_SCREENSHOT])[0],
    desktopImage: idsFor(media, 'media', [FAKE_FOUR_DESKTOP])[0],
    _status: 'published',
  },
];
