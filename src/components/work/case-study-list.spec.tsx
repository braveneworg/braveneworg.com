/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { type BoundFunctions, type queries, render, screen, within } from '@testing-library/react';

import { exampleCaseStudies } from '@/components/blocks/example-docs';
import type { CaseStudy, Media } from '@/payload-types';

import { CaseStudyList } from './case-study-list';

const desktop = (slug: string): Media => ({
  id: `desktop-${slug}`,
  alt: `${slug} on a desktop`,
  url: `/api/media/file/${slug}-desktop.webp`,
  width: 1440,
  height: 900,
  createdAt: '',
  updatedAt: '',
});

/** The seeded case studies as the Work page reads them: the desktop screenshot populated. */
const CASE_STUDIES: CaseStudy[] = exampleCaseStudies.map((caseStudy) => ({
  ...caseStudy,
  desktopImage: desktop(caseStudy.slug),
}));

const NCPS = CASE_STUDIES[0] as CaseStudy;

const list = (): BoundFunctions<typeof queries> => within(screen.getByRole('region', { name: 'Case studies' }));

describe('CaseStudyList', () => {
  it('lists every case study in the order it was given', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(
      list()
        .getAllByRole('heading', { level: 3 })
        .map(({ textContent }) => textContent)
    ).toEqual(['North Carolina Pro Services', 'mkelley33.com', 'Fake Four Inc.']);
  });

  it('makes each heading the link to its case study', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(
      list()
        .getAllByRole('heading', { level: 3 })
        .map((heading) => within(heading).getByRole('link').getAttribute('href'))
    ).toEqual(['/work/north-carolina-pro-services', '/work/mkelley33', '/work/fake-four-inc']);
  });

  // Owner rule (2026-11-15), every page: a heading that is a link is blue and underlined only under the pointer.
  it('draws each heading link blue, underlined only under the pointer', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(
      list()
        .getAllByRole('heading', { level: 3 })
        .map((heading) => within(heading).getByRole('link').classList)
        .map((classList) => [
          classList.contains('text-accent'),
          classList.contains('underline'),
          classList.contains('hover:underline'),
        ])
    ).toEqual(Array.from({ length: 3 }, () => [true, false, true]));
  });

  it('closes each heading link with an arrow', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(
      list()
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.querySelector('a svg.lucide-arrow-right') !== null)
    ).toEqual([true, true, true]);
  });

  // Owner rule (2026-11-15), this page: a link under a heading is blue and underlined at rest, and loses the
  // underline under the pointer.
  it('draws the links under each heading blue and underlined until the pointer is on them', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(
      list()
        .getAllByRole('link')
        .filter((link) => link.closest('h3') === null)
        .map(({ classList }) =>
          ['text-accent', 'underline', 'hover:no-underline'].every((name) => classList.contains(name))
        )
    ).toEqual(Array.from({ length: 6 }, () => true));
  });

  it('shows the summary of each case study', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(list().getByText(NCPS.summary)).toBeInTheDocument();
  });

  it('pictures each site on a desktop, in a browser window', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(
      list()
        .getAllByRole('img', { hidden: true })
        .map((img) => img.getAttribute('alt'))
    ).toEqual(['north-carolina-pro-services on a desktop', 'mkelley33 on a desktop', 'fake-four-inc on a desktop']);
  });

  // The first window stands above the fold on a desktop; the others are below it.
  it('fetches the first screenshot eagerly and the rest as they come into view', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(
      list()
        .getAllByRole('img', { hidden: true })
        .map((img) => img.getAttribute('loading'))
    ).toEqual(['eager', 'lazy', 'lazy']);
  });

  // The window opens the case study under the pointer, as a picture is expected to. The heading already says where
  // it goes, so the window is not a second stop for the keyboard or a second link for a screen reader.
  it('opens the case study from the screenshot without a second link to hear or tab to', () => {
    const { container } = render(<CaseStudyList caseStudies={[NCPS]} />);

    const pictureLink = container.querySelector('a:has(img)');

    expect([
      pictureLink?.getAttribute('href'),
      pictureLink?.getAttribute('aria-hidden'),
      pictureLink?.getAttribute('tabindex'),
    ]).toEqual(['/work/north-carolina-pro-services', 'true', '-1']);
  });

  it('holds a desktop-shaped slot until a screenshot is uploaded', () => {
    render(<CaseStudyList caseStudies={exampleCaseStudies.slice(0, 1)} />);

    expect(screen.getByText('Desktop screenshot')).toHaveClass('aspect-[16/10]');
  });

  it('names the live site of each case study, opened in a new tab', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(
      ['ncpsweb.com', 'mkelley33.com', 'fakefourrecords.com'].map((host) =>
        list()
          .getByRole('link', { name: `Visit ${host} (opens in a new tab)` })
          .getAttribute('target')
      )
    ).toEqual(['_blank', '_blank', '_blank']);
  });

  it('leaves the live site out for a case study without an address', () => {
    render(<CaseStudyList caseStudies={[{ ...NCPS, website: null }]} />);

    expect(list().queryByRole('link', { name: /opens in a new tab/ })).not.toBeInTheDocument();
  });

  // The visible words are the same on every row; a screen reader hears which case study each one reads.
  it('closes each row with a link that names the case study it reads', () => {
    render(<CaseStudyList caseStudies={CASE_STUDIES} />);

    expect(list().getByRole('link', { name: 'Read the North Carolina Pro Services case study' })).toHaveAttribute(
      'href',
      '/work/north-carolina-pro-services'
    );
  });

  // An arrow on the heading, a globe for the address, an arrow out for the new tab, an arrow on for the case study:
  // drawn, never read.
  it('hides every icon from a screen reader', () => {
    const { container } = render(<CaseStudyList caseStudies={[NCPS]} />);

    expect([...container.querySelectorAll('svg')].map((icon) => icon.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
      'true',
      'true',
    ]);
  });

  it('says so when there are no case studies yet', () => {
    render(<CaseStudyList caseStudies={[]} />);

    expect(screen.getByRole('region', { name: 'Case studies' })).toHaveTextContent('Case studies are on their way.');
  });
});
