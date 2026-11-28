/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** What a photograph's licence asks to be shown with it (the Media document's `credit` group). */
export interface MediaCredit {
  author: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  changes: string;
}

/** One file in `src/seed/media/`, with its alt text and, when it is someone else's photograph, its credit. */
export interface MediaSeed {
  filename: string;
  alt: string;
  credit?: MediaCredit;
}

const COMMONS = 'https://commons.wikimedia.org/wiki/File:';

type License = 'CC0' | 'CC BY 2.0' | 'CC BY 3.0' | 'CC BY-SA 4.0';

const LICENSE_URLS = new Map<License, string>([
  ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
  ['CC BY 2.0', 'https://creativecommons.org/licenses/by/2.0/'],
  ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'],
  ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
]);

/** Where a photograph came from: its author, its licence and its page's name on Wikimedia Commons. */
interface CommonsSource {
  author: string;
  license: License;
  file: string;
}

/**
 * A photograph from Wikimedia Commons, scaled down and re-encoded as WebP,
 * which is the change its credit states.
 */
const fromCommons = (filename: string, alt: string, { author, license, file }: CommonsSource): MediaSeed => ({
  filename,
  alt,
  credit: {
    author,
    license,
    licenseUrl: LICENSE_URLS.get(license) ?? '',
    sourceUrl: `${COMMONS}${file}`,
    changes: 'resized',
  },
});

// The town pages' photographs (2026-11-19): the town, then a neighborhood,
// for each of the six. None is the owner's. Each was chosen by eye from
// Wikimedia Commons under a licence that allows a business to use it, and
// the page prints its credit under it (`town-place.tsx`). The alt text says
// what the photograph shows; the caption in `towns.ts` names the place.
const townPhotos: MediaSeed[] = [
  fromCommons(
    'wake-forest-south-white-street.webp',
    'Two-story brick storefronts with awnings on both sides of South White Street, under a cloudy sky',
    { author: 'Rysnap1024', license: 'CC BY-SA 4.0', file: 'Wake_forest_nc_downtown.jpg' }
  ),
  fromCommons(
    'wake-forest-historic-district.webp',
    'A two-story red brick house with a white columned porch, behind clipped boxwoods',
    { author: 'Steelers3814', license: 'CC BY-SA 4.0', file: 'South_Brick_House_-_Wake_Forest,_NC.jpg' }
  ),
  fromCommons(
    'raleigh-skyline.webp',
    'The towers of downtown Raleigh above the trees, seen from Dorothea Dix Park on a clear evening',
    { author: 'Abhiram Juvvadi', license: 'CC BY-SA 4.0', file: 'Raleigh_Skyline.jpg' }
  ),
  fromCommons(
    'raleigh-historic-oakwood.webp',
    'A white Victorian house with a wraparound porch, under the bare branches of an oak',
    { author: 'Willthacheerleader18', license: 'CC0', file: 'House_in_Historic_Oakwood.jpg' }
  ),
  fromCommons(
    'durham-american-tobacco-campus.webp',
    'A steel sign that spells Durham, in front of brick tobacco warehouses and the white Lucky Strike water tower',
    {
      author: 'Warren LeMay',
      license: 'CC0',
      file: 'Durham_Sign,_American_Tobacco_Campus,_Durham,_NC_(49160927798).jpg',
    }
  ),
  fromCommons(
    'durham-ninth-street.webp',
    'The lit window of the Regulator Bookshop under green awnings on Ninth Street, at dusk',
    { author: 'Wgreaves', license: 'CC BY 3.0', file: 'The_Regulator_Bookshop.jpg' }
  ),
  fromCommons(
    'cary-downtown-park.webp',
    'People on blankets and lawn chairs in front of the pavilion stage at Downtown Cary Park',
    { author: 'DowntownCaryPark', license: 'CC0', file: 'Downtown_Cary_Park.jpg' }
  ),
  fromCommons('cary-arts-center.webp', 'Wide steps up to the white columned portico of the brick Cary Arts Center', {
    author: 'Pithon314',
    license: 'CC BY-SA 4.0',
    file: 'Cary_Arts_Center.jpg',
  }),
  fromCommons(
    'apex-salem-street.webp',
    'The crossing at Salem Street in downtown Apex, between brick and painted storefronts under a blue sky',
    { author: 'Pithon314', license: 'CC0', file: 'Apex_Downtown_2025.jpg' }
  ),
  fromCommons(
    'apex-historic-district.webp',
    'A white house with tall columns at the end of a brick path between two magnolias',
    { author: 'Willthacheerleader18', license: 'CC0', file: '103_S_Salem_St,_Apex,_NC_(4).jpg' }
  ),
  fromCommons(
    'chapel-hill-franklin-street.webp',
    'The corner of Franklin and Columbia streets, with brick buildings and a white church steeple beyond',
    { author: 'PerryPlanet', license: 'CC0', file: 'Franklin_street_chapel_hill.JPG' }
  ),
  fromCommons(
    'chapel-hill-southern-village.webp',
    'Shops under dark red umbrellas along a brick sidewalk in Southern Village, with a steeple at the end of the street',
    { author: 'Payton Chung', license: 'CC BY 2.0', file: 'Southern_Village.jpg' }
  ),
];

// The files the owner uploaded through the admin, copied here so that a
// re-seed finds them by file name and never asks for them again. Alt text is
// the owner's, word for word. The headshot is the one the About profile
// block shows.
//
// Data only: the styleguide's block examples bundle this module, and a path
// resolved here would run inside webpack, where `import.meta.dirname` is
// undefined. `media-files.ts` resolves the files for the seed.
export const mediaSeeds: MediaSeed[] = [
  { filename: 'ncpsweb-phone-1.webp', alt: 'ncpsweb.com screenshot' },
  // The owner's own WebP upload, under the name the database gave it (the
  // `-1` is Payload's, for a second file of that name). The file name is the
  // key a re-seed matches on, so it is never tidied.
  { filename: 'fakefourrecords-mobile-1.webp', alt: 'Redesign and development of Fake Four Inc. (Work in Progress)' },
  { filename: '2026-20-31-headshot.jpg', alt: 'Michaux Kelley, Founder and Principal Engineer of Brave New Org, LLC' },
  // The Services hero's screenshot: the owner's capture of the whole page, cut to the 1170 × 2340 the phone frame
  // shows (owner, 2026-11-28). Whole, it was 13212 rows tall and cost a phone 143 KB for the first 2340 of them.
  { filename: 'mkelley33-phone.png', alt: 'My professional development website' },
  // The same three sites on a desktop, for the Work page: the owner's uploads
  // (mirrored 2026-11-15), which replaced the captures the seed first shipped.
  // The `-2` is Payload's, for a third file of that name.
  { filename: 'ncpsweb-desktop-2.webp', alt: 'NCPS desktop site image' },
  { filename: 'mkelley33-desktop-2.webp', alt: 'mkelley33.com my professional development site' },
  { filename: 'fakefourrecords-desktop-2.webp', alt: 'Fake Four Inc. (WIP) record label site' },
  ...townPhotos,
];
