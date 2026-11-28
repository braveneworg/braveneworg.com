/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { readFile } from 'node:fs/promises';

import { ImageResponse } from 'next/og';

import type { renderOgImage as RenderOgImage } from './og-image';

vi.mock('node:fs/promises', () => {
  const readFileMock = vi.fn();
  return { default: { readFile: readFileMock }, readFile: readFileMock };
});
vi.mock('next/og', () => ({ ImageResponse: vi.fn() }));

const readFileMock = vi.mocked(readFile);
const imageResponseMock = vi.mocked(ImageResponse);

/** A fresh copy of the module: it caches the font, and tests run in a shuffled order. */
const loadRenderOgImage = async (): Promise<typeof RenderOgImage> => {
  vi.resetModules();
  const { renderOgImage } = await import('./og-image');
  return renderOgImage;
};

describe('renderOgImage', () => {
  beforeEach(() => {
    readFileMock.mockReset();
    imageResponseMock.mockReset();
  });

  // A module-level read rejected in production, where the font was not in the
  // function bundle, and the unhandled rejection exited the Node process.
  it('reads the font when a card is rendered, not when the module loads', async () => {
    const renderOgImage = await loadRenderOgImage();
    expect(readFileMock).not.toHaveBeenCalled();

    readFileMock.mockResolvedValue(Buffer.from('woff'));
    await renderOgImage('Services', 'Launch Site');

    expect(readFileMock).toHaveBeenCalledTimes(1);
  });

  it('draws the card with Manrope 800 from the file it read', async () => {
    const renderOgImage = await loadRenderOgImage();
    const font = Buffer.from('woff');
    readFileMock.mockResolvedValue(font);

    await renderOgImage('Services', 'Launch Site');

    expect(imageResponseMock.mock.calls[0]?.[1]).toMatchObject({
      fonts: [{ name: 'Manrope', data: font, weight: 800, style: 'normal' }],
    });
  });

  it('reads the font once and shares it between cards', async () => {
    const renderOgImage = await loadRenderOgImage();
    readFileMock.mockResolvedValue(Buffer.from('woff'));

    await renderOgImage('Services', 'Launch Site');
    await renderOgImage('Work', 'North Carolina Pro Services');

    expect(readFileMock).toHaveBeenCalledTimes(1);
  });

  it('fails only that card when the font is missing, and reads again next time', async () => {
    const renderOgImage = await loadRenderOgImage();
    readFileMock.mockRejectedValueOnce(new Error('ENOENT'));

    await expect(renderOgImage('Services', 'Launch Site')).rejects.toThrow('ENOENT');

    readFileMock.mockResolvedValue(Buffer.from('woff'));
    await expect(renderOgImage('Services', 'Launch Site')).resolves.toBeDefined();
  });
});
