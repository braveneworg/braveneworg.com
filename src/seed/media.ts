/** One file in `src/seed/media/`, with the alt text the owner gave it. */
export interface MediaSeed {
  filename: string;
  alt: string;
}

// The files the owner uploaded through the admin, copied here so that a
// re-seed finds them by file name and never asks for them again. Alt text is
// the owner's, word for word. The headshot is the one the About profile
// block (PR #21) shows; nothing on main references it yet.
//
// Data only: the styleguide's block examples bundle this module, and a path
// resolved here would run inside webpack, where `import.meta.dirname` is
// undefined. `media-files.ts` resolves the files for the seed.
export const mediaSeeds: MediaSeed[] = [
  { filename: 'ncpsweb-phone-1.webp', alt: 'ncpsweb.com screenshot' },
  // The owner's PNG screenshot (1.3 MB) re-encoded as WebP at quality 85,
  // under 200 KB for the About hero's frame above the fold.
  { filename: 'fakefourrecords-mobile.webp', alt: 'Redesign and development of Fake Four Inc. (Work in Progress)' },
  { filename: '2026-20-31-headshot.jpg', alt: 'Michaux Kelley, Founder and Principal Engineer of Brave New Org' },
];
