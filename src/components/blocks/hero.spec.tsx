/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { exampleCaseStudies } from './example-docs';
import { Hero } from './hero';
import { heroExample } from './hero.example';

const SCREENSHOT = {
  id: 'm1',
  alt: 'A phone showing a fast site',
  url: '/api/media/file/hero.jpg',
  width: 1170,
  height: 2340,
  createdAt: '',
  updatedAt: '',
};

describe('Hero', () => {
  it('is the page h1 on a navy band', () => {
    render(<Hero {...heroExample} />);

    const heading = screen.getByRole('heading', { level: 1 });

    expect([heading.textContent, heading.closest('section')?.className.includes('bg-ink')]).toEqual([
      heroExample.heading,
      true,
    ]);
  });

  // On the landing page a soft white radial glow sits behind the headline and
  // lede, centred on them and fading out across the band; the eyebrow and CTAs
  // sit outside it.
  it('spotlights the headline and lede on the landing page', () => {
    render(<Hero {...heroExample} landing />);

    const spotlight = screen.getByRole('heading', { level: 1 }).parentElement;

    expect([
      spotlight?.className.includes('before:bg-[radial-gradient('),
      spotlight?.className.includes('before:inset-[-50%]'),
      spotlight?.textContent,
    ]).toEqual([true, true, `${heroExample.heading}${heroExample.subheading}`]);
  });

  // Everywhere else a smaller, fixed oval sits just behind the headline, which
  // the wrapper shrinks to; the lede stays outside it.
  it('puts a smaller spot behind the headline alone on other pages', () => {
    render(<Hero {...heroExample} />);

    const spotlight = screen.getByRole('heading', { level: 1 }).parentElement;

    expect([
      spotlight?.className.includes('before:w-144'),
      spotlight?.className.includes('self-start'),
      spotlight?.textContent,
    ]).toEqual([true, true, heroExample.heading]);
  });

  it('keeps the CTAs above the glow', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('link', { name: 'See our work' }).parentElement).toHaveClass('relative');
  });

  // The band of the chosen boards: an accent glow low behind the phone over
  // navy that darkens toward its foot, faint signal rings centred where the
  // phone stands, and a white wedge that ends the band on a diagonal.
  it('lights the band with the glow and the signal rings and ends it on the angled edge', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveClass(
      'band-glow',
      'band-rings',
      'band-wedge'
    );
  });

  it('clips the spotlight at the sides of the band so it never widens the page', () => {
    render(<Hero {...heroExample} landing />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveClass('overflow-x-clip');
  });

  it('cuts the deeper wedge on the landing page, where the phone overlaps it', () => {
    render(<Hero {...heroExample} landing />);

    expect([
      screen.getByRole('heading', { level: 1 }).closest('section')?.className.includes('md:after:h-[110px]'),
      screen.getByText('Phone screenshot: client site, above the fold').parentElement?.className,
    ]).toEqual([true, expect.stringMatching(/\brelative\b.*\bz-10\b.*\bmd:-mb-20\b/)]);
  });

  // The About page: the profile below lifts its photo over the band's edge, so
  // the band ends sooner than on other inner pages, and starts sooner too.
  it('ends sooner when the block below lifts its image over the edge', () => {
    render(<Hero {...heroExample} imageCaseStudy={null} overlapped />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')?.firstElementChild).toHaveClass(
      'md:pt-10',
      'pb-12',
      'md:pb-20'
    );
  });

  // The case study link above the frame is a 24px text link, as tall as the live site link that stood there until
  // 2026-12-04, so the band starts where it does without it. The 44px button it was for a day started it 20px sooner.
  it('starts no sooner above a lifted block for the case study link above the frame', () => {
    render(<Hero {...heroExample} overlapped />);

    const band = screen.getByRole('heading', { level: 1 }).closest('section')?.firstElementChild;

    expect(['md:pt-10', 'md:pt-5', 'md:pb-20'].map((name) => band?.classList.contains(name))).toEqual([
      true,
      false,
      true,
    ]);
  });

  // From md up, where the phone shows, a third of it hangs past the band's edge here too: the band
  // ends 128px above the frame's foot, so the column's margin is the band's 80px bottom padding, those 128px and the
  // 36px of the live site link. It stands on the foot of its row, as on any other inner page.
  it('hangs a third of the phone past the edge when the block below is lifted', () => {
    render(<Hero {...heroExample} overlapped />);

    expect(screen.getByText('Phone screenshot: client site, above the fold').parentElement).toHaveClass(
      'relative',
      'z-10',
      'md:-mb-61',
      'md:self-end'
    );
  });

  it('hangs the frame as far above a lifted block when no live site link stands below it', () => {
    render(<Hero {...heroExample} imageWebsite={null} overlapped />);

    expect(screen.getByText('Phone screenshot: client site, above the fold').parentElement).toHaveClass(
      'md:-mb-52',
      'md:self-end'
    );
  });

  // An inner page nothing overlaps: the band ends 128px above the frame's foot, and the angled edge is about 58px
  // deep under the frame, so about a third of the 560px frame stands on the white page. The column's negative margin
  // is the band's 72px bottom padding and those 128px.
  it('hangs a third of the phone past the bottom edge on an inner page nothing overlaps', () => {
    render(<Hero {...heroExample} imageWebsite={null} />);

    expect(screen.getByText('Phone screenshot: client site, above the fold').parentElement?.className).toEqual(
      expect.stringMatching(/\brelative\b.*\bz-10\b.*\bmd:-mb-50\b/)
    );
  });

  // The white the phone hangs into is the band's own bottom margin: the 128px and 40px clear of the next block.
  it('leaves the white the phone hangs into below the band', () => {
    render(<Hero {...heroExample} imageWebsite={null} />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveClass('md:mb-42');
  });

  // The live site link stands 12px under the frame and is 24px tall, so the column hangs 36px further for the
  // frame to cross the edge at the same place, and the band leaves 36px more white.
  it('hangs the frame as far when the live site link stands below it', () => {
    render(<Hero {...heroExample} />);

    expect([
      screen.getByText('Phone screenshot: client site, above the fold').parentElement?.classList.contains('md:-mb-59'),
      screen.getByRole('heading', { level: 1 }).closest('section')?.classList.contains('md:mb-51'),
    ]).toEqual([true, true]);
  });

  // The case study link stands above the frame, inside the band, so it takes nothing from the hang.
  it('hangs the frame no further for the case study link above it', () => {
    render(<Hero {...heroExample} imageWebsite={null} />);

    expect([
      screen.getByRole('link', { name: /case study$/ }).parentElement?.classList.contains('md:-mb-50'),
      screen.getByRole('heading', { level: 1 }).closest('section')?.classList.contains('md:mb-42'),
    ]).toEqual([true, true]);
  });

  // Beside text taller than the band's share of the phone, a centred column would ride up and hang less than its
  // margin says. Standing on the row's foot, the frame crosses the edge at the same place whatever the text.
  it('stands the hanging phone on the foot of its row', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByText('Phone screenshot: client site, above the fold').parentElement).toHaveClass('md:self-end');
  });

  // The landing phone overlaps the deeper wedge and a lifted block keeps clear of the hang itself, so neither band
  // leaves white below it.
  it('leaves no white of its own below the landing band or a band above a lifted block', () => {
    const { rerender } = render(<Hero {...heroExample} landing />);
    const landing = screen.getByRole('heading', { level: 1 }).closest('section')?.className;

    rerender(<Hero {...heroExample} overlapped />);

    expect(
      [landing, screen.getByRole('heading', { level: 1 }).closest('section')?.className].map((classes) =>
        /(^|\s)(md:)?mb-(42|51)(\s|$)/.test(classes ?? '')
      )
    ).toEqual([false, false]);
  });

  // The boards' tablet is the landing page: its text keeps the 460px the boards give it, so the phone wraps under
  // it below lg. Anywhere else the text gives way to 300px, and the phone stands beside it from md up, where a
  // block can stand beside the hang.
  it('stands the phone beside the text from md up off the landing page', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.parentElement).toHaveClass('basis-75');
  });

  it('keeps the boards’ text column on the landing page', () => {
    render(<Hero {...heroExample} landing />);

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.parentElement).toHaveClass('basis-115');
  });

  // A case study's page: the screenshot is the subject, so the phone's column shows below md too, full width under
  // the text, where every other hero hides it.
  it('shows the phone below md when asked to', () => {
    render(<Hero {...heroExample} imageCaseStudy={null} phoneAtEveryWidth />);

    const column = screen.getByText(heroExample.imagePlaceholder ?? '').parentElement;

    expect([
      column?.classList.contains('flex'),
      column?.classList.contains('w-full'),
      column?.classList.contains('hidden'),
    ]).toEqual([true, true, false]);
  });

  // The screenshot is eager, so a phone would download it for a column it never shows: 30 KB ahead of the page's
  // own text and styles. Told the image is a pixel wide below md, the browser takes the optimiser's smallest file.
  it('has a phone fetch next to nothing for the screenshot it does not show', () => {
    render(<Hero {...heroExample} image={SCREENSHOT} />);

    expect(screen.getByRole('img', { name: SCREENSHOT.alt })).toHaveAttribute('sizes', '(min-width: 768px) 280px, 1px');
  });

  it('has a phone fetch the screenshot whole where it shows it', () => {
    render(<Hero {...heroExample} image={SCREENSHOT} phoneAtEveryWidth />);

    expect(screen.getByRole('img', { name: SCREENSHOT.alt })).toHaveAttribute('sizes', '280px');
  });

  // Below md the band's bottom padding is 56px, not 72px, so the column's margin is 184px for the band to end the
  // same 128px above the frame's foot, and the band leaves the same 168px of white at every width.
  it('hangs the phone as far past the edge below md when it shows there', () => {
    render(<Hero {...heroExample} imageWebsite={null} phoneAtEveryWidth />);

    const column = screen.getByText(heroExample.imagePlaceholder ?? '').parentElement;
    const band = screen.getByRole('heading', { level: 1 }).closest('section');

    expect([
      column?.classList.contains('-mb-46'),
      column?.classList.contains('md:-mb-50'),
      band?.classList.contains('mb-42'),
    ]).toEqual([true, true, true]);
  });

  it('hangs the frame as far below md when the live site link stands below it', () => {
    render(<Hero {...heroExample} phoneAtEveryWidth />);

    const column = screen.getByText(heroExample.imagePlaceholder ?? '').parentElement;
    const band = screen.getByRole('heading', { level: 1 }).closest('section');

    expect([
      column?.classList.contains('-mb-55'),
      column?.classList.contains('md:-mb-59'),
      band?.classList.contains('mb-51'),
    ]).toEqual([true, true, true]);
  });

  it('leaves no white below a band with no phone to hang', () => {
    render(<Hero blockType="hero" heading="Services" />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')?.className).not.toMatch(/md:mb-/);
  });

  it('keeps the full band on an inner page with no phone', () => {
    render(<Hero blockType="hero" heading="Services" />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')?.firstElementChild).toHaveClass(
      'md:pt-14',
      'md:pb-18'
    );
  });

  // The phone's column sets the band's height, so every pixel above the frame pushes the page's content down by
  // one. With a phone the band starts 40px under the header from md up, as it does above a lifted block.
  it('starts the band sooner on an inner page whose phone hangs', () => {
    render(<Hero {...heroExample} imageCaseStudy={null} />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')?.firstElementChild).toHaveClass(
      'md:pt-10',
      'md:pb-18'
    );
  });

  // The case study link above the frame is 24px tall and stands 12px clear of it, the 36px the live site link took
  // there before it. The band starts 40px under the header with it as without it, so the frame and the page's
  // content stay where they were, and the Services packages stay above the fold of a laptop.
  it('starts the band no sooner when the case study link stands above the frame', () => {
    render(<Hero {...heroExample} />);

    const band = screen.getByRole('heading', { level: 1 }).closest('section')?.firstElementChild;

    expect(['md:pt-10', 'md:pt-5', 'md:pb-18'].map((name) => band?.classList.contains(name))).toEqual([
      true,
      false,
      true,
    ]);
  });

  // The landing page is the boards' design and is not held to the fold: its band starts where it did.
  it('keeps the landing band where it starts, with or without the case study link', () => {
    render(<Hero {...heroExample} landing />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')?.firstElementChild).toHaveClass('md:pt-14');
  });

  // The block below reads the hang from the band: that a phone hangs over its top right corner from md up, and
  // whether the live site link under the frame makes the hang 36px deeper.
  it('tells the block below what hangs past its edge', () => {
    const { rerender } = render(<Hero {...heroExample} />);
    const captioned = screen.getByRole('heading', { level: 1 }).closest('section')?.getAttribute('data-hang');

    rerender(<Hero {...heroExample} imageWebsite={null} />);

    expect([
      captioned,
      screen.getByRole('heading', { level: 1 }).closest('section')?.getAttribute('data-hang'),
    ]).toEqual(['captioned', 'frame']);
  });

  it('tells a lifted block below what hangs past its edge too', () => {
    render(<Hero {...heroExample} overlapped />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveAttribute('data-hang', 'captioned');
  });

  // An address the live site link cannot be drawn for leaves nothing under the frame, and so no deeper hang.
  it('names the frame alone when the address is not one the live site link shows', () => {
    render(<Hero {...heroExample} imageWebsite="http://ncpsweb.com" />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveAttribute('data-hang', 'frame');
  });

  it('names no hang on the landing page, where the phone overlaps the wedge', () => {
    render(<Hero {...heroExample} landing />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).not.toHaveAttribute('data-hang');
  });

  it('names no hang without a phone', () => {
    render(<Hero blockType="hero" heading="Services" />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).not.toHaveAttribute('data-hang');
  });

  // From md up a block that stands beside the hang starts straight under the band, its heading to the left of the
  // phone, so the band keeps no white for it there. Any other block still gets the white.
  it('keeps no white below the band from md up for a block that stands beside the hang', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toHaveClass(
      'md:mb-51',
      'md:has-[+.beside-hang]:mb-0'
    );
  });

  it('keeps the headline to the boards’ measure beside the phone', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('md:max-w-[15ch]');
  });

  // Beside the phone on a tablet the text column starts from 300px, and a one-word headline at the display size
  // ("mkelley33.com", about 395px) ran under the frame. Between md and lg the headline is 44px there.
  it('sets the headline smaller beside the phone on a tablet', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('md:max-lg:text-44');
  });

  it('keeps the display size on the landing page, where the phone sits under the text on a tablet', () => {
    render(<Hero {...heroExample} landing />);

    expect(screen.getByRole('heading', { level: 1 })).not.toHaveClass('md:max-lg:text-44');
  });

  // With no phone beside it the headline has the band's width to itself: a town page's sentence takes two lines
  // where the boards' measure breaks it over four, and the band is that much shorter.
  it('lets the headline run wider on a band with no phone', () => {
    render(<Hero blockType="hero" heading="Websites that bring Wake Forest service businesses more calls." />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('md:max-w-[24ch]');
  });

  it('opens with the location, linked to its map, and the eyebrow', () => {
    render(<Hero {...heroExample} />);

    const opener = screen.getByRole('heading', { level: 1 }).parentElement?.previousElementSibling;

    // The location's map is an outside link, so a screen reader hears where it opens.
    expect([
      opener?.textContent,
      screen.getByRole('link', { name: 'Wake Forest, NC (opens in a new tab)' }).getAttribute('href'),
    ]).toEqual([
      'Wake Forest, NC (opens in a new tab) · Serving the Triangle, surrounding communities, and beyond',
      heroExample.location?.href,
    ]);
  });

  // 3e · 2: the eyebrow on the navy band is orange. The lighter one: the band's glow and spotlight lighten the navy
  // behind it, and the board's orange measured 3.7:1 there.
  it('sets the opener in the lighter orange', () => {
    render(<Hero {...heroExample} />);

    const opener = screen.getByRole('heading', { level: 1 }).parentElement?.previousElementSibling;

    expect([opener?.classList.contains('text-orange-light'), opener?.classList.contains('text-orange')]).toEqual([
      true,
      false,
    ]);
  });

  it('opens with the eyebrow alone when there is no location', () => {
    render(<Hero blockType="hero" heading="Services" eyebrow="Serving the Triangle" />);

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.previousElementSibling).toHaveTextContent(
      /^Serving the Triangle$/
    );
  });

  it('opens with the location alone when there is no eyebrow', () => {
    render(
      <Hero
        blockType="hero"
        heading="Services"
        location={{ label: 'Wake Forest, NC', href: '/web-design/wake-forest' }}
      />
    );

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.previousElementSibling).toHaveTextContent(
      /^Wake Forest, NC$/
    );
  });

  it('starts with the heading when there is neither', () => {
    render(<Hero blockType="hero" heading="Services" />);

    expect(screen.getByRole('heading', { level: 1 }).parentElement?.previousElementSibling).toBeNull();
  });

  it('shows the subheading', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByText(heroExample.subheading ?? '')).toBeInTheDocument();
  });

  it('links the primary CTA', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveAttribute('href', '/audit');
  });

  // 3e · 1: orange is for the audit. A hero that leads elsewhere keeps the accent.
  it('draws a primary CTA to the audit in the orange', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveClass('bg-orange');
  });

  // The accent outline is lost on navy; white is the one that shows there.
  it('outlines the focused primary CTA in white, the outline that shows on the band', () => {
    render(<Hero {...heroExample} />);

    const cta = screen.getByRole('link', { name: 'Request a website audit' });

    expect([
      cta.classList.contains('focus-visible:outline-white'),
      cta.classList.contains('focus-visible:outline-accent'),
    ]).toEqual([true, false]);
  });

  it('keeps the accent on a primary CTA that leads elsewhere', () => {
    render(<Hero blockType="hero" heading="About" primaryCta={{ label: 'Connect', href: 'https://example.com' }} />);

    expect(screen.getByRole('link', { name: /^Connect/ })).toHaveClass('bg-accent');
  });

  it('outlines the secondary CTA on the band', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('link', { name: 'See our work' })).toHaveClass('border-ink-line');
  });

  it('shows a lone primary CTA when there is no secondary one', () => {
    render(<Hero blockType="hero" heading="Audit" primaryCta={{ label: 'Request a website audit', href: '/audit' }} />);

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['Request a website audit']);
  });

  it('shows a lone secondary CTA when there is no primary one', () => {
    render(<Hero blockType="hero" heading="Work" secondaryCta={{ label: 'See our work', href: '/work' }} />);

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['See our work']);
  });

  it('renders no CTA links when none are set', () => {
    render(<Hero blockType="hero" heading="Services" />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  // The design's phone frame stands beside the heading from md up only.
  it('holds the phone frame from md up until the image arrives', () => {
    render(<Hero {...heroExample} />);

    const slot = screen.getByText('Phone screenshot: client site, above the fold');

    expect([slot.className.includes('aspect-[1/2]'), slot.parentElement?.className.includes('md:flex')]).toEqual([
      true,
      true,
    ]);
  });

  const PLACEHOLDER = 'Phone screenshot: client site, above the fold';
  const follows = (later: Element, earlier: Element): boolean =>
    Boolean(earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING);

  // Owner request (2026-12-04): the case study link stands above the frame and the live site link below it.
  it('links the case study above the frame, by the client for a screen reader', () => {
    render(<Hero {...heroExample} />);

    const link = screen.getByRole('link', { name: 'Read the North Carolina Pro Services case study' });

    expect([link.getAttribute('href'), follows(screen.getByText(PLACEHOLDER), link)]).toEqual([
      '/work/north-carolina-pro-services',
      true,
    ]);
  });

  it('names the pictured site below the frame, linked to it in a new tab', () => {
    render(<Hero {...heroExample} />);

    const link = screen.getByRole('link', { name: 'Visit ncpsweb.com (opens in a new tab)' });

    expect([link.getAttribute('href'), follows(link, screen.getByText(PLACEHOLDER))]).toEqual([
      'https://ncpsweb.com',
      true,
    ]);
  });

  // Owner request (2026-12-04): the case study link is a white link, not the white button. Above the frame it is
  // always on the navy band, where white text reads and the white outline shows a keyboard's focus.
  it('draws the case study link as a white link, not a button', () => {
    render(<Hero {...heroExample} />);

    const link = screen.getByRole('link', { name: /case study$/ });

    expect(
      ['text-white', 'focus-visible:outline-white', 'bg-white', 'min-h-11'].map((name) => link.classList.contains(name))
    ).toEqual([true, true, false, false]);
  });

  it('underlines the case study link under the pointer and not at rest', () => {
    render(<Hero {...heroExample} />);

    const link = screen.getByRole('link', { name: /case study$/ });

    expect(['hover:underline', 'underline'].map((name) => link.classList.contains(name))).toEqual([true, false]);
  });

  // The arrow is the icon the Work page's case study links end in, and a screen reader is not told of it.
  it('closes the case study link with the arrow icon', () => {
    render(<Hero {...heroExample} />);

    const arrows = screen.getByRole('link', { name: /case study$/ }).querySelectorAll('svg.lucide-arrow-right');

    expect([arrows.length, arrows[0]?.getAttribute('aria-hidden')]).toEqual([1, 'true']);
  });

  // The link is a flex container, so its words are one inline box: as bare text runs beside the hidden client name
  // they lose the spaces between them.
  it('keeps the words of the case study link in one box beside the arrow', () => {
    render(<Hero {...heroExample} />);

    const link = screen.getByRole('link', { name: /case study$/ });

    expect([link.children.length, link.firstElementChild?.textContent]).toEqual([
      2,
      'Read the North Carolina Pro Services case study',
    ]);
  });

  // 24px is the smallest target WCAG 2.2 AA allows, and what the band's start is worked out from.
  it('keeps the case study link 24px tall', () => {
    render(<Hero {...heroExample} />);

    expect(screen.getByRole('link', { name: /case study$/ })).toHaveClass('min-h-6');
  });

  // Below the frame the live site link stands on the white the phone hangs into, off the band, where white text
  // would not show: it is the accent blue of every link on white.
  it('sets the live site link in the accent blue, which reads on the white under the frame', () => {
    render(<Hero {...heroExample} />);

    const link = screen.getByRole('link', { name: /^Visit ncpsweb\.com/ });

    expect([
      link.classList.contains('text-accent'),
      link.classList.contains('focus-visible:outline-accent'),
      link.classList.contains('text-white'),
    ]).toEqual([true, true, false]);
  });

  // The two links caption the frame, so they come and go with it: hidden on a phone.
  it('keeps both links in the frame column, which shows from md up only', () => {
    render(<Hero {...heroExample} />);

    const column = screen.getByText(PLACEHOLDER).parentElement;

    expect([
      column?.classList.contains('hidden'),
      column?.contains(screen.getByRole('link', { name: /^Visit ncpsweb\.com/ })),
      column?.contains(screen.getByRole('link', { name: /case study$/ })),
    ]).toEqual([true, true, true]);
  });

  it('shows no case study link while the case study is a draft', () => {
    render(<Hero {...heroExample} imageCaseStudy={{ ...exampleCaseStudies[0], _status: 'draft' }} />);

    expect(screen.queryByRole('link', { name: /case study$/ })).not.toBeInTheDocument();
  });

  it('shows no case study link when the case study was not populated', () => {
    render(<Hero {...heroExample} imageCaseStudy="case-study-id" />);

    expect(screen.queryByRole('link', { name: /case study$/ })).not.toBeInTheDocument();
  });

  it('shows the frame alone when neither link is set', () => {
    render(<Hero blockType="hero" heading="Services" imagePlaceholder={PLACEHOLDER} />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows neither link without a frame to caption', () => {
    render(
      <Hero
        blockType="hero"
        heading="Services"
        imageWebsite="https://ncpsweb.com"
        imageCaseStudy={exampleCaseStudies[0]}
      />
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows no frame without an image or a placeholder', () => {
    render(<Hero blockType="hero" heading="Services" />);

    expect(screen.queryByText('(image coming soon)', { exact: false })).not.toBeInTheDocument();
  });

  it('shows a populated image with its alt text', () => {
    render(
      <Hero
        {...heroExample}
        image={{
          id: 'm1',
          alt: 'A phone showing a fast site',
          url: '/api/media/file/hero.jpg',
          width: 1600,
          height: 1000,
          createdAt: '',
          updatedAt: '',
        }}
      />
    );

    expect(screen.getByRole('img', { name: 'A phone showing a fast site' })).toBeInTheDocument();
  });
});

/** What a link shows of where it opens: its target, its `rel`, how many up-right arrows. */
const opening = (anchor: HTMLElement): (string | number | null)[] => [
  anchor.getAttribute('target'),
  anchor.getAttribute('rel'),
  anchor.querySelectorAll('svg.lucide-arrow-up-right').length,
];

// Owner rule (2026-11-21): an outside link opens in a new tab and ends in the up-right arrow.
describe('Hero with outside links', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  const MAP = 'https://www.google.com/maps/search/?api=1&query=Wake+Forest%2C+NC';

  it('opens the location’s map in a new tab, closed by the arrow', () => {
    render(<Hero blockType="hero" heading="Services" location={{ label: 'Wake Forest, NC', href: MAP }} />);

    expect(opening(screen.getByRole('link', { name: 'Wake Forest, NC (opens in a new tab)' }))).toEqual([
      '_blank',
      'noopener',
      1,
    ]);
  });

  it('keeps a location that is a page of this site in this tab', () => {
    render(
      <Hero
        blockType="hero"
        heading="Services"
        location={{ label: 'Wake Forest, NC', href: '/web-design/wake-forest' }}
      />
    );

    expect(opening(screen.getByRole('link', { name: 'Wake Forest, NC' }))).toEqual([null, null, 0]);
  });

  it('opens a call to action on another site in a new tab, closed by the arrow', () => {
    render(
      <Hero
        blockType="hero"
        heading="About"
        primaryCta={{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/someone' }}
        secondaryCta={{ label: 'Our work', href: '/work' }}
      />
    );

    expect([
      opening(screen.getByRole('link', { name: 'LinkedIn (opens in a new tab)' })),
      opening(screen.getByRole('link', { name: 'Our work' })),
    ]).toEqual([
      ['_blank', 'noopener', 1],
      [null, null, 0],
    ]);
  });
});
