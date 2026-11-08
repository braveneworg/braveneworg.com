import { readdirSync } from 'node:fs';
import path from 'node:path';

import { MEDIA_DIR, mediaFilePath, mediaSeeds } from './media';

describe('media seeds', () => {
  it('keep the files beside this module, out of the gitignored upload directory', () => {
    expect(MEDIA_DIR).toBe(path.join(import.meta.dirname, 'media'));
  });

  it('resolve each file by name inside that directory', () => {
    expect(mediaFilePath('ncpsweb-phone-1.webp')).toBe(path.join(MEDIA_DIR, 'ncpsweb-phone-1.webp'));
  });

  // Every seeded file ships, and nothing ships that the seed does not name.
  it('ship exactly the files they name', () => {
    expect(readdirSync(path.join(import.meta.dirname, 'media')).sort()).toEqual(
      mediaSeeds.map(({ filename }) => filename).sort()
    );
  });
});
