/** One file in `src/seed/media/`, with the alt text the owner gave it. */
export interface MediaSeed {
  filename: string;
  alt: string;
}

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
  // The Services hero's screenshot, the owner's PNG as uploaded (1.3 MB, a full-page capture).
  { filename: 'mkelley33-phone.png', alt: 'My professional development website' },
  // The same three sites on a desktop, for the Work page: the owner's uploads
  // (mirrored 2026-11-15), which replaced the captures the seed first shipped.
  // The `-2` is Payload's, for a third file of that name.
  { filename: 'ncpsweb-desktop-2.webp', alt: 'NCPS desktop site image' },
  { filename: 'mkelley33-desktop-2.webp', alt: 'mkelley33.com my professional development site' },
  { filename: 'fakefourrecords-desktop-2.webp', alt: 'Fake Four Inc. (WIP) record label site' },
];
