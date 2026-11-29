/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { fireEvent, render, screen } from '@testing-library/react';

import { AnyLink } from '@/components/ui/any-link';

import { OutsideLinkTips } from './outside-link-tips';

/** A screen 1280 wide: the bubble is 140 × 28, and the header ends 70px down. */
const BUBBLE = { width: '140px', height: '28px' };
const HEADER_BOTTOM = 70;

/** The frosted strip that hangs under the header: its `::after`, 16px tall, a pixel below the hairline. */
const STRIP = { height: '16px', marginTop: '1px' };
const STRIP_DEPTH = 17;

interface Where {
  /** The right edge of the arrow's box, from the left of the screen. */
  right: number;
  /** The top of the arrow's box, from the top of the screen. */
  top: number;
}

const box = ({ right, top }: Where): DOMRect => new DOMRect(right - 16, top, 16, 20);

/** Stands an element at a place on the screen: a layout the test environment does not compute. */
const standAt = (element: Element, rect: DOMRect): void => {
  Object.defineProperty(element, 'getBoundingClientRect', { configurable: true, value: () => rect });
};

/** Mid-screen, with room for the bubble on every side. */
const ROOMY: Where = { right: 640, top: 400 };

const renderPage = (): { unmount: () => void } => {
  const { container, unmount } = render(
    <>
      <OutsideLinkTips />
      <header>
        <AnyLink href="https://example.com/nav">Partner</AnyLink>
      </header>
      <main>
        <AnyLink href="https://example.com/one">One</AnyLink>
        <AnyLink href="https://example.com/two">Two</AnyLink>
        <AnyLink href="/services">Services</AnyLink>
        <button type="button">Elsewhere</button>
      </main>
    </>
  );

  for (const header of container.querySelectorAll('header')) {
    standAt(header, new DOMRect(0, 0, 1280, HEADER_BOTTOM));
  }

  for (const mark of container.querySelectorAll('[data-tip]')) {
    standAt(mark, box(ROOMY));
  }

  return { unmount };
};

/** A link by the words it shows; an outside link's name goes on to say where it opens. */
const linkTo = (label: string): HTMLElement =>
  screen.getByRole('link', { name: (name) => name === label || name === `${label} (opens in a new tab)` });

const markOf = (name: string): HTMLElement => {
  const mark = linkTo(name).querySelector<HTMLElement>('[data-tip]');

  if (mark === null) {
    throw new Error(`${name} has no arrow box`);
  }

  return mark;
};

const stand = (name: string, where: Where): void => standAt(markOf(name), box(where));

/** How many times a bubble's size has been read. */
const bubbleMeasurements = (): number =>
  vi
    .mocked(globalThis.getComputedStyle)
    .mock.calls.filter(([element, pseudo]) => pseudo === '::after' && element.tagName !== 'HEADER').length;

const dismissed = (name: string): boolean => markOf(name).hasAttribute('data-tip-dismissed');

describe('OutsideLinkTips', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
    // Only the bubble's size is made up; every other style is the environment's own, which the queries read.
    const computedStyle = globalThis.getComputedStyle.bind(globalThis);

    vi.spyOn(globalThis, 'getComputedStyle').mockImplementation((element, pseudo) => {
      if (pseudo !== '::after') {
        return computedStyle(element, pseudo);
      }

      return (element.tagName === 'HEADER' ? STRIP : BUBBLE) as CSSStyleDeclaration;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('draws nothing of its own', () => {
    const { container } = render(<OutsideLinkTips />);

    expect(container).toBeEmptyDOMElement();
  });

  describe('on Escape (WCAG 1.4.13: a bubble can be dismissed without moving the pointer)', () => {
    it('hides the bubble of the link under the pointer', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.keyDown(document, { key: 'Escape' });

      expect(dismissed('One')).toBe(true);
    });

    it('hides the bubble of the link that has keyboard focus', () => {
      renderPage();
      linkTo('Two').focus();
      fireEvent.keyDown(document, { key: 'Escape' });

      expect(dismissed('Two')).toBe(true);
    });

    it('hides it when the pointer is on the arrow inside the link', () => {
      renderPage();
      fireEvent.pointerOver(markOf('One'));
      fireEvent.keyDown(document, { key: 'Escape' });

      expect(dismissed('One')).toBe(true);
    });

    it('leaves every other link’s bubble alone', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.keyDown(document, { key: 'Escape' });

      expect([dismissed('Two'), dismissed('Partner')]).toEqual([false, false]);
    });

    it('does nothing on another key', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.keyDown(document, { key: 'Enter' });

      expect(dismissed('One')).toBe(false);
    });

    it('does nothing while no outside link is under the pointer or focused', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('Services'));
      fireEvent.keyDown(document, { key: 'Escape' });

      expect([dismissed('One'), dismissed('Two'), dismissed('Partner')]).toEqual([false, false, false]);
    });

    it('keeps the bubble hidden while the pointer moves inside the link', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.pointerOut(linkTo('One'), { relatedTarget: markOf('One') });

      expect(dismissed('One')).toBe(true);
    });

    it('lets the bubble show again once the pointer has left the link', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.pointerOut(linkTo('One'), { relatedTarget: screen.getByRole('button') });

      expect(dismissed('One')).toBe(false);
    });

    // The pointer has gone to the browser's own bar, or to another window: there is nothing it went to.
    it('lets the bubble show again once the pointer has left the page', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.pointerOut(linkTo('One'), { relatedTarget: null });

      expect(dismissed('One')).toBe(false);
    });

    it('lets the bubble show again once focus has left the link', () => {
      renderPage();
      linkTo('Two').focus();
      fireEvent.keyDown(document, { key: 'Escape' });
      screen.getByRole('button').focus();

      expect(dismissed('Two')).toBe(false);
    });

    // The link is still pointed at or still focused: the bubble would come straight back.
    it('keeps the bubble hidden when the pointer leaves a link that still has focus', () => {
      renderPage();
      linkTo('One').focus();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.pointerOut(linkTo('One'), { relatedTarget: screen.getByRole('button') });

      expect(dismissed('One')).toBe(true);
    });

    it('keeps the bubble hidden when focus leaves a link still under the pointer', () => {
      renderPage();
      linkTo('One').focus();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.keyDown(document, { key: 'Escape' });
      screen.getByRole('button').focus();

      expect(dismissed('One')).toBe(true);
    });

    it('stops listening when it leaves the page', () => {
      const { unmount } = renderPage();
      const mark = markOf('One');

      fireEvent.pointerOver(linkTo('One'));
      unmount();
      fireEvent.keyDown(document, { key: 'Escape' });

      expect(mark.hasAttribute('data-tip-dismissed')).toBe(false);
    });
  });

  describe('where the bubble would leave the screen', () => {
    it('hangs it above the arrow with its right edge on the arrow where there is room', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('One'));

      expect([markOf('One').dataset.tipSide, markOf('One').hasAttribute('data-tip-below')]).toEqual([undefined, false]);
    });

    // The bubble is 140px wide: an arrow 100px from the left edge has no room for it on that side.
    it('turns it to start at the arrow when it would run off the left of the screen', () => {
      renderPage();
      stand('One', { right: 100, top: 400 });
      fireEvent.pointerOver(linkTo('One'));

      expect(markOf('One').dataset.tipSide).toBe('start');
    });

    it('does the same for a link reached by keyboard', () => {
      renderPage();
      stand('Two', { right: 100, top: 400 });
      linkTo('Two').focus();

      expect(markOf('Two').dataset.tipSide).toBe('start');
    });

    // The header is pinned over the page: a bubble that rose behind it would not be seen.
    it('hangs it below the arrow when it would rise behind the pinned header', () => {
      renderPage();
      stand('One', { right: 640, top: HEADER_BOTTOM + 10 });
      fireEvent.pointerOver(linkTo('One'));

      expect(markOf('One').hasAttribute('data-tip-below')).toBe(true);
    });

    // The strip is the header's and is painted over the page: a bubble that rose into it would show through it blurred.
    it('hangs it below the arrow when it would rise into the frosted strip under the header', () => {
      renderPage();
      stand('One', { right: 640, top: HEADER_BOTTOM + STRIP_DEPTH + 20 });
      fireEvent.pointerOver(linkTo('One'));

      expect(markOf('One').hasAttribute('data-tip-below')).toBe(true);
    });

    it('hangs it above the arrow once it clears the strip', () => {
      renderPage();
      stand('One', { right: 640, top: HEADER_BOTTOM + STRIP_DEPTH + 28 });
      fireEvent.pointerOver(linkTo('One'));

      expect(markOf('One').hasAttribute('data-tip-below')).toBe(false);
    });

    it('lets a bubble in the header rise to the top of the screen', () => {
      renderPage();
      stand('Partner', { right: 640, top: 40 });
      fireEvent.pointerOver(linkTo('Partner'));

      expect(markOf('Partner').hasAttribute('data-tip-below')).toBe(false);
    });

    it('hangs a bubble in the header below its arrow when it would leave the top of the screen', () => {
      renderPage();
      stand('Partner', { right: 640, top: 20 });
      fireEvent.pointerOver(linkTo('Partner'));

      expect(markOf('Partner').hasAttribute('data-tip-below')).toBe(true);
    });

    // The page has scrolled or the window has grown since the last visit.
    it('puts the bubble back once there is room again', () => {
      renderPage();
      stand('One', { right: 100, top: HEADER_BOTTOM + 10 });
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.pointerOut(linkTo('One'), { relatedTarget: screen.getByRole('button') });
      stand('One', ROOMY);
      fireEvent.pointerOver(linkTo('One'));

      expect([markOf('One').dataset.tipSide, markOf('One').hasAttribute('data-tip-below')]).toEqual([undefined, false]);
    });

    it('measures a link once per visit, not on every move inside it', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('One'));
      fireEvent.pointerOver(markOf('One'));

      expect(bubbleMeasurements()).toBe(1);
    });

    it('measures nothing for a link to this site', () => {
      renderPage();
      fireEvent.pointerOver(linkTo('Services'));

      expect(bubbleMeasurements()).toBe(0);
    });
  });
});
