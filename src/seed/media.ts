import path from 'node:path';

/** One file in `src/seed/media/`, with the alt text the owner gave it. */
export interface MediaSeed {
  filename: string;
  alt: string;
}

/** Where the seeded files live; `media/` at the repo root is Payload's upload directory and is gitignored. */
export const MEDIA_DIR = path.join(import.meta.dirname, 'media');

/** The local path of a seeded file, for `payload.create({ filePath })`. */
export const mediaFilePath = (filename: string): string => path.join(MEDIA_DIR, filename);

// The files the owner uploaded through the admin, copied here so that a
// re-seed finds them by file name and never asks for them again. Alt text is
// the owner's, word for word. The headshot is the one the About profile
// block (PR #21) shows; nothing on main references it yet.
export const mediaSeeds: MediaSeed[] = [
  { filename: 'ncpsweb-phone-1.webp', alt: 'ncpsweb.com screenshot' },
  // The owner's PNG screenshot (1.3 MB) re-encoded as WebP at quality 85,
  // under 200 KB for the About hero's frame above the fold.
  { filename: 'fakefourrecords-mobile.webp', alt: 'Redesign and development of Fake Four Inc. (Work in Progress)' },
  { filename: '2026-20-31-headshot.jpg', alt: 'Michaux Kelley, Founder and Principal Engineer of Brave New Org' },
];
