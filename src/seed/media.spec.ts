import { readdirSync } from 'node:fs';
import path from 'node:path';

import { mediaSeeds } from './media';

describe('media seeds', () => {
  // Every seeded file ships, and nothing ships that the seed does not name.
  it('name exactly the files in src/seed/media', () => {
    expect(readdirSync(path.join(import.meta.dirname, 'media')).sort()).toEqual(
      mediaSeeds.map(({ filename }) => filename).sort()
    );
  });
});
