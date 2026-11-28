/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { draftMode } from 'next/headers';
import { notFound } from 'next/navigation';

import { render, screen } from '@testing-library/react';

import { exampleServices, exampleTowns } from '@/components/blocks/example-docs';
import { ServicesRepository } from '@/lib/repositories/ServicesRepository';
import { TownsRepository } from '@/lib/repositories/TownsRepository';

import TownPage, { generateMetadata, generateStaticParams } from './page';

const jsonLdTypes = (): string[] =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) =>
    [JSON.parse(script.textContent ?? '[]')].flat().map((node: { '@type': string }) => node['@type'])
  );

vi.mock('@/lib/repositories/TownsRepository', () => ({ TownsRepository: { list: vi.fn(), findBySlug: vi.fn() } }));
vi.mock('@/lib/repositories/ServicesRepository', () => ({ ServicesRepository: { list: vi.fn() } }));

const propsFor = (town: string): PageProps<'/web-design/[town]'> =>
  ({ params: Promise.resolve({ town }), searchParams: Promise.resolve({}) }) as PageProps<'/web-design/[town]'>;

const WAKE_FOREST = exampleTowns[0];

describe('Town page', () => {
  beforeEach(() => {
    vi.mocked(TownsRepository.list).mockResolvedValue(exampleTowns);
    vi.mocked(ServicesRepository.list).mockResolvedValue(exampleServices);
  });

  it('prebuilds one page per town', async () => {
    expect(await generateStaticParams()).toEqual([
      { town: 'wake-forest' },
      { town: 'raleigh' },
      { town: 'durham' },
      { town: 'cary' },
      { town: 'apex' },
      { town: 'chapel-hill' },
    ]);
  });

  it('shows the town', async () => {
    vi.mocked(TownsRepository.findBySlug).mockResolvedValue(WAKE_FOREST ?? null);

    render(await TownPage(propsFor('wake-forest')));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Wake Forest');
  });

  it('shows only the featured packages', async () => {
    vi.mocked(TownsRepository.findBySlug).mockResolvedValue(WAKE_FOREST ?? null);

    render(await TownPage(propsFor('wake-forest')));

    expect(screen.queryByText('Care Plan')).not.toBeInTheDocument();
  });

  it('reads the draft town and the latest services in draft mode', async () => {
    // Draft mode is asked twice: once for the town's own read, once for the services list.
    const DRAFT_ON = { isEnabled: true, enable: vi.fn(), disable: vi.fn() };
    vi.mocked(draftMode).mockResolvedValueOnce(DRAFT_ON).mockResolvedValueOnce(DRAFT_ON);
    vi.mocked(TownsRepository.findBySlug).mockResolvedValue(WAKE_FOREST ?? null);

    await TownPage(propsFor('wake-forest'));

    expect([
      vi.mocked(TownsRepository.findBySlug).mock.calls[0],
      vi.mocked(ServicesRepository.list).mock.calls[0],
    ]).toEqual([['wake-forest', { draft: true }], [{ draft: true }]]);
  });

  it('is a 404 for an unknown town', async () => {
    vi.mocked(TownsRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(notFound).mockImplementationOnce(() => {
      throw new Error('NEXT_NOT_FOUND');
    });

    await expect(TownPage(propsFor('nowhere'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  // The seeded towns carry the owner's search titles (mirrored 2026-11-21).
  it("is titled with the town's own search title", async () => {
    vi.mocked(TownsRepository.findBySlug).mockResolvedValue(WAKE_FOREST ?? null);

    expect((await generateMetadata(propsFor('wake-forest'))).title).toBe(
      'Web Application Design and Development in Wake Forest, NC'
    );
  });

  it('is titled for web design in the town when the town has no search title', async () => {
    vi.mocked(TownsRepository.findBySlug).mockResolvedValue(WAKE_FOREST ? { ...WAKE_FOREST, meta: undefined } : null);

    expect((await generateMetadata(propsFor('wake-forest'))).title).toBe('Web design in Wake Forest');
  });

  it('carries breadcrumb structured data', async () => {
    vi.mocked(TownsRepository.findBySlug).mockResolvedValue(WAKE_FOREST ?? null);

    render(await TownPage(propsFor('wake-forest')));

    expect(jsonLdTypes()).toEqual(['BreadcrumbList']);
  });
});
