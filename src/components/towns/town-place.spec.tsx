/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen, within } from '@testing-library/react';

import type { Media, Town } from '@/payload-types';
import { paragraphs } from '@/seed/lexical';

import { TownPlace } from './town-place';

const media = (overrides: Partial<Media>): Media => ({
  id: 'm1',
  alt: 'Brick storefronts on South White Street',
  url: '/api/media/file/wake-forest-downtown.webp',
  width: 1600,
  height: 1067,
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

const DOWNTOWN = media({
  credit: {
    author: 'Rysnap1024',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Wake_forest_nc_downtown.jpg',
    changes: 'resized',
  },
});

const HISTORIC = media({
  id: 'm2',
  alt: 'A two-storey brick house behind boxwoods',
  url: '/api/media/file/wake-forest-historic-district.webp',
});

type Place = Pick<Town, 'name' | 'localHeading' | 'localBody' | 'photos'>;

const WAKE_FOREST: Place = {
  name: 'Wake Forest',
  localHeading: 'From White Street to Heritage',
  localBody: paragraphs(
    'Downtown is a few blocks of brick storefronts.',
    'Most of the town lives in newer neighbourhoods.'
  ),
  photos: [
    { id: 'p1', image: DOWNTOWN, caption: 'South White Street, downtown Wake Forest' },
    { id: 'p2', image: HISTORIC, caption: 'The Wake Forest Historic District' },
  ],
};

const figures = (): HTMLElement[] => screen.getAllByRole('figure');

describe('TownPlace', () => {
  it("names its region by the town's own heading", () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(screen.getByRole('region', { name: 'From White Street to Heritage' })).toBeInTheDocument();
  });

  it('heads the region with an h2', () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('From White Street to Heritage');
  });

  it('names the region after the town when it has copy but no heading', () => {
    render(<TownPlace town={{ ...WAKE_FOREST, localHeading: null }} />);

    expect(screen.getByRole('region', { name: 'About Wake Forest' })).toBeInTheDocument();
  });

  it("sets the town's copy as paragraphs", () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(screen.getByText('Most of the town lives in newer neighbourhoods.').tagName).toBe('P');
  });

  it('shows each photograph by its alt text', () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(screen.getAllByRole('img').map((image) => image.getAttribute('alt'))).toEqual([
      'Brick storefronts on South White Street',
      'A two-storey brick house behind boxwoods',
    ]);
  });

  // The block stands straight after the hero, so the town's photograph is
  // above the fold and on a phone the largest thing there. The
  // neighbourhood's is a third of its size and waits its turn.
  it("loads the town's photograph eagerly and first, and the neighbourhood's lazily", () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(
      screen.getAllByRole('img').map((img) => [img.getAttribute('loading'), img.getAttribute('fetchpriority')])
    ).toEqual([
      ['eager', 'high'],
      ['lazy', 'auto'],
    ]);
  });

  it('loads a lone photograph eagerly and first', () => {
    render(
      <TownPlace town={{ ...WAKE_FOREST, photos: [{ id: 'p1', image: DOWNTOWN, caption: 'Downtown Wake Forest' }] }} />
    );

    const img = screen.getByRole('img');

    expect([img.getAttribute('loading'), img.getAttribute('fetchpriority')]).toEqual(['eager', 'high']);
  });

  it('captions each photograph with the place it shows', () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(figures().map((figure) => within(figure).getByText(/Wake Forest/).textContent)).toEqual([
      'South White Street, downtown Wake Forest',
      'The Wake Forest Historic District',
    ]);
  });

  // The licence's terms: who made it and where it came from, the licence, and what was changed.
  it('credits the photographer, linked to where the photograph came from', () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(within(figures()[0] as HTMLElement).getByRole('link', { name: /^Rysnap1024/ })).toHaveAttribute(
      'href',
      'https://commons.wikimedia.org/wiki/File:Wake_forest_nc_downtown.jpg'
    );
  });

  it('names the licence, linked to its terms', () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(within(figures()[0] as HTMLElement).getByRole('link', { name: /^CC BY-SA 4\.0/ })).toHaveAttribute(
      'href',
      'https://creativecommons.org/licenses/by-sa/4.0/'
    );
  });

  // Each linked name is followed by the words a screen reader hears for an outside link.
  it('says what was changed', () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(figures()[0]).toHaveTextContent(
      'Photo: Rysnap1024 (opens in a new tab), CC BY-SA 4.0 (opens in a new tab), resized.'
    );
  });

  it("prints no credit under one of the business's own images", () => {
    render(<TownPlace town={WAKE_FOREST} />);

    expect(figures()[1]).not.toHaveTextContent('Photo:');
  });

  it('names a photographer with no page to link as plain text', () => {
    const image = media({ credit: { author: 'A neighbour', license: 'CC0' } });

    render(<TownPlace town={{ ...WAKE_FOREST, photos: [{ id: 'p1', image, caption: 'Downtown Wake Forest' }] }} />);

    expect(screen.getByRole('figure')).toHaveTextContent('Photo: A neighbour, CC0.');
  });

  // A relation the read did not populate is an id, and an id draws nothing.
  it('leaves out a photograph the read did not populate', () => {
    render(<TownPlace town={{ ...WAKE_FOREST, photos: [{ id: 'p1', image: 'm1', caption: 'Downtown' }] }} />);

    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
  });

  it('stands as copy alone when the town has no photographs', () => {
    render(<TownPlace town={{ ...WAKE_FOREST, photos: [] }} />);

    expect(screen.getByRole('region', { name: 'From White Street to Heritage' })).toHaveTextContent(
      'Downtown is a few blocks of brick storefronts.'
    );
  });

  it('renders nothing for a town with neither copy nor photographs', () => {
    const { container } = render(
      <TownPlace town={{ name: 'Wake Forest', localHeading: null, localBody: null, photos: [] }} />
    );

    expect(container).toBeEmptyDOMElement();
  });
});

/** What a link shows of where it opens: its target, its `rel`, how many up-right arrows. */
const opening = (anchor: HTMLElement): (string | number | null)[] => [
  anchor.getAttribute('target'),
  anchor.getAttribute('rel'),
  anchor.querySelectorAll('svg.lucide-arrow-up-right').length,
];

// Owner rule (2026-11-21): an outside link opens in a new tab and ends in the up-right arrow.
describe('TownPlace with a credited photograph', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  it('opens the photographer’s page and the licence in a new tab, each closed by the arrow', () => {
    render(<TownPlace town={WAKE_FOREST} />);

    const credit = within(figures()[0] as HTMLElement);

    expect([
      opening(credit.getByRole('link', { name: 'Rysnap1024 (opens in a new tab)' })),
      opening(credit.getByRole('link', { name: 'CC BY-SA 4.0 (opens in a new tab)' })),
    ]).toEqual([
      ['_blank', 'noopener', 1],
      ['_blank', 'noopener', 1],
    ]);
  });
});
