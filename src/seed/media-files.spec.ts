import path from 'node:path';

import { mediaFilePath } from './media-files';

describe('mediaFilePath', () => {
  it('resolves a seeded file by name inside src/seed/media', () => {
    expect(mediaFilePath('ncpsweb-phone-1.webp')).toBe(path.join(import.meta.dirname, 'media', 'ncpsweb-phone-1.webp'));
  });
});
