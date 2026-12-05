/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { usePathname } from 'next/navigation';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToStaticMarkup } from 'react-dom/server';

import { MainNav } from './main-nav';

const NAV = [
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
  { label: 'About', href: '/about' },
];

// Each list item is laid out `step` pixels after the one before it, 80px wide and 24px tall, flush with the nav.
let step = 120;
const ITEM_WIDTH = 80;
const ITEM_HEIGHT = 24;

// How many times a list item's box has been read: each read makes the browser lay the page out first.
let reads = 0;

const indexOf = (element: HTMLElement): number =>
  element.parentElement ? [...element.parentElement.children].indexOf(element) : -1;

// The nav is the items' offset parent; happy-dom has no layout, so the items report these offsets instead.
const OFFSETS: Record<'offsetLeft' | 'offsetTop' | 'offsetWidth' | 'offsetHeight', (item: HTMLElement) => number> = {
  offsetLeft: (item) => indexOf(item) * step,
  offsetTop: () => 0,
  offsetWidth: () => ITEM_WIDTH,
  offsetHeight: () => ITEM_HEIGHT,
};

const layOut = (): (() => void) => {
  const originals = Object.entries(OFFSETS).map(([name]) => [
    name,
    Object.getOwnPropertyDescriptor(HTMLElement.prototype, name),
  ]) as [string, PropertyDescriptor | undefined][];

  for (const [name, size] of Object.entries(OFFSETS)) {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        if (this.tagName !== 'LI') {
          return 0;
        }

        reads += 1;

        return size(this);
      },
    });
  }

  return () => {
    for (const [name, descriptor] of originals) {
      if (descriptor) {
        Object.defineProperty(HTMLElement.prototype, name, descriptor);
      }
    }
  };
};

/**
 * The browser's part of a `ResizeObserver`: it reports an item once the page has been laid out. Nothing is
 * reported here until a test lays the page out.
 */
class LayoutObserver {
  static readonly live = new Set<LayoutObserver>();

  private readonly report: () => void;

  private observing = false;

  constructor(report: () => void) {
    this.report = report;
    LayoutObserver.live.add(this);
  }

  observe(): void {
    this.observing = true;
  }

  unobserve(): void {
    this.observing = false;
  }

  disconnect(): void {
    LayoutObserver.live.delete(this);
  }

  deliver(): void {
    if (this.observing) {
      this.report();
    }
  }
}

/** The browser lays the page out and every observer reports its item. */
const layOutPage = (): void => {
  act(() => {
    for (const observer of LayoutObserver.live) {
      observer.deliver();
    }
  });
};

const glow = (): HTMLElement | null =>
  screen.getByRole('navigation', { name: 'Main' }).querySelector('[data-nav-glow]');

const positionOf = (element: HTMLElement | null): string[] =>
  ['--glow-x', '--glow-y', '--glow-w', '--glow-h'].map((name) => element?.style.getPropertyValue(name) ?? '');

interface RenderNavOptions {
  /** Whether the browser has laid the page out since the nav mounted. `false` stops at the moment of hydration. */
  laidOut?: boolean;
}

const renderNav = (pathname: string, { laidOut = true }: RenderNavOptions = {}): ReturnType<typeof userEvent.setup> => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(<MainNav navItems={NAV} />);

  if (laidOut) {
    layOutPage();
  }

  return userEvent.setup();
};

const link = (name: string): HTMLElement =>
  within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name });

describe('MainNav', () => {
  let restoreLayout: () => void = () => {};

  beforeEach(() => {
    step = 120;
    reads = 0;
    restoreLayout = layOut();
    vi.stubGlobal('ResizeObserver', LayoutObserver);
  });

  afterEach(() => {
    restoreLayout();
    LayoutObserver.live.clear();
    vi.unstubAllGlobals();
  });

  it('lists the nav items in order', () => {
    renderNav('/');

    expect(
      within(screen.getByRole('navigation', { name: 'Main' }))
        .getAllByRole('link')
        .map((item) => item.getAttribute('href'))
    ).toEqual(['/services', '/work', '/about']);
  });

  it('shows from md up and leaves the phone to the menu button', () => {
    renderNav('/');

    expect(screen.getByRole('navigation', { name: 'Main' })).toHaveClass('hidden', 'md:block');
  });

  // At 768, the first width that shows the nav, six items at the boards' 28px gap are 6px too wide to stand
  // beside the logo. Below 800 the gap is 24px; from 800 up it is the boards'.
  it('closes the gap between items below 800 so the nav stays beside the logo', () => {
    renderNav('/');

    expect(screen.getByRole('navigation', { name: 'Main' }).querySelector('ul')).toHaveClass(
      'gap-6',
      'min-[800px]:gap-7'
    );
  });

  it('names the current page for assistive technology', () => {
    renderNav('/work');

    expect([link('Work'), link('Services')].map((item) => item.getAttribute('aria-current'))).toEqual(['page', null]);
  });

  it('keeps the section lit on a page nested under it', () => {
    renderNav('/work/north-carolina-pro-services');

    expect(link('Work')).toHaveAttribute('aria-current', 'page');
  });

  // The text stays white in every state; the glow behind it is the only hover and current-page cue.
  it('does not underline a hovered link', () => {
    renderNav('/');

    expect(link('Work')).not.toHaveClass('hover:underline');
  });

  it('keeps a visible focus ring on every link', () => {
    renderNav('/');

    expect(link('Work')).toHaveClass('focus-visible:outline-2', 'focus-visible:outline-white');
  });

  // Before any script runs (the server HTML, a reader with scripts off) the
  // current page's item draws the glow itself. No measuring is needed for it.
  it('draws the glow behind the current page in the server HTML', () => {
    vi.mocked(usePathname).mockReturnValue('/work');

    const html = renderToStaticMarkup(<MainNav navItems={NAV} />);
    const items = [...html.matchAll(/<li[^>]*>/g)].map(([tag]) => tag.includes('before:nav-glow'));

    expect([items, html.includes('data-nav-glow')]).toEqual([[false, true, false], false]);
  });

  // Reading an item's box makes the browser lay the whole page out there and then. While the page hydrates
  // that is the middle of Next's own work, before the first frame on a slow phone: PageSpeed Insights reported
  // it as a forced reflow of 30 ms. The first placing waits for the browser's own layout instead.
  it('reads no layout while it mounts', () => {
    renderNav('/work', { laidOut: false });

    expect(reads).toBe(0);
  });

  // Between hydration and the browser's layout the moving glow has no box yet, so the item still draws its own.
  it('leaves the current page its own glow until the browser has laid the page out', () => {
    renderNav('/work', { laidOut: false });

    const items = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('listitem');

    expect([items.map((item) => item.className.includes('before:nav-glow')), glow()]).toEqual([
      [false, true, false],
      null,
    ]);
  });

  it('measures a hovered item at once, with no layout to wait for', async () => {
    const user = renderNav('/work', { laidOut: false });

    await user.hover(link('About'));

    expect(positionOf(glow())).toEqual(['240px', '0px', '80px', '24px']);
  });

  // Once its item is measured, one moving element takes over from the item's
  // own glow, so the two never show at once.
  it('hands the glow to one moving element once its item is measured', () => {
    renderNav('/work');

    const items = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('listitem');

    expect([items.map((item) => item.className.includes('before:nav-glow')), glow()?.className]).toEqual([
      [false, false, false],
      expect.stringContaining('before:nav-glow'),
    ]);
  });

  it('rests the glow on the current page', () => {
    renderNav('/work');

    expect(positionOf(glow())).toEqual(['120px', '0px', '80px', '24px']);
  });

  it('is decoration: hidden from assistive technology and under the pointer', () => {
    renderNav('/work');

    expect([glow()?.getAttribute('aria-hidden'), glow()?.classList.contains('pointer-events-none')]).toEqual([
      'true',
      true,
    ]);
  });

  // The ring glow is a miniature of the hero's, so it is drawn by one utility
  // in globals.css and slides rather than jumps between items.
  it('slides between items and fades in and out', () => {
    renderNav('/work');

    expect(glow()).toHaveClass('transition-[translate,width,height,opacity]', 'starting:opacity-0');
  });

  it('follows the pointer to a hovered item', async () => {
    const user = renderNav('/work');

    await user.hover(link('About'));

    expect(positionOf(glow())).toEqual(['240px', '0px', '80px', '24px']);
  });

  it('comes back when the pointer returns to an earlier item', async () => {
    const user = renderNav('/work');

    await user.hover(link('About'));
    await user.hover(link('Services'));

    expect(positionOf(glow())).toEqual(['0px', '0px', '80px', '24px']);
  });

  it('returns to the current page when the pointer leaves the nav', async () => {
    const user = renderNav('/work');

    await user.hover(link('About'));
    await user.unhover(link('About'));

    expect(positionOf(glow())).toEqual(['120px', '0px', '80px', '24px']);
  });

  // Keyboard users get the same cue: the glow follows focus as it follows the pointer.
  it('follows focus from the keyboard', async () => {
    const user = renderNav('/work');

    await user.tab();

    expect(positionOf(glow())).toEqual(['0px', '0px', '80px', '24px']);
  });

  it('returns to the current page when focus leaves the links', async () => {
    const user = renderNav('/work');

    await user.tab();
    await user.tab();
    await user.tab();
    await user.tab();

    expect(positionOf(glow())).toEqual(['120px', '0px', '80px', '24px']);
  });

  // The audit page is the header's button, not a nav item, so nothing is lit until the pointer arrives.
  it('shows no glow on a page outside the nav', () => {
    renderNav('/audit');

    expect(glow()).toHaveClass('opacity-0');
  });

  it('appears under the pointer on a page outside the nav', async () => {
    const user = renderNav('/audit');

    await user.hover(link('About'));

    expect([glow()?.classList.contains('opacity-0'), positionOf(glow())]).toEqual([
      false,
      ['240px', '0px', '80px', '24px'],
    ]);
  });

  // Fading in where the pointer is, not sliding from wherever it last faded
  // out, needs a fresh element: the previous one is replaced, not reused.
  it('fades in where the pointer is rather than sliding from the last spot', async () => {
    const user = renderNav('/');

    await user.hover(link('About'));
    await user.unhover(link('About'));
    const faded = glow();
    await user.hover(link('Services'));

    expect([faded === glow(), positionOf(glow())]).toEqual([false, ['0px', '0px', '80px', '24px']]);
  });

  it('keeps one element while sliding between items', async () => {
    const user = renderNav('/work');
    const resting = glow();

    await user.hover(link('About'));

    expect(glow()).toBe(resting);
  });

  it('fades out when the pointer leaves on a page outside the nav', async () => {
    const user = renderNav('/audit');

    await user.hover(link('About'));
    await user.unhover(link('About'));

    expect(glow()).toHaveClass('opacity-0');
  });

  // The web fonts arrive after the first paint and the header wraps on a
  // tablet, so the glow is placed again when its item or the viewport resizes.
  it('moves with its item when the viewport is resized', () => {
    renderNav('/work');

    step = 150;
    act(() => {
      globalThis.dispatchEvent(new Event('resize'));
    });

    expect(positionOf(glow())).toEqual(['150px', '0px', '80px', '24px']);
  });

  it('stays put when a resize leaves its item where it was', () => {
    renderNav('/work');
    const resting = glow();

    act(() => {
      globalThis.dispatchEvent(new Event('resize'));
    });

    expect([glow(), positionOf(glow())]).toEqual([resting, ['120px', '0px', '80px', '24px']]);
  });

  // Focus leaving one link while the pointer rests on another leaves the pointer's link lit.
  it('ignores focus leaving a link that is not the lit one', async () => {
    const user = renderNav('/work');

    await user.tab();
    await user.hover(link('About'));
    fireEvent.blur(link('Services'));

    expect(positionOf(glow())).toEqual(['240px', '0px', '80px', '24px']);
  });
});

// Owner decision (2026-11-21): Home is the first nav item. Every path is nested under `/`, so the link must be
// current on the home page alone, and on `/index`, the name production renders the home page under.
describe('MainNav with Home among its items', () => {
  const WITH_HOME = [{ label: 'Home', href: '/' }, ...NAV];

  const currentAt = (pathname: string): (string | null)[] => {
    vi.mocked(usePathname).mockReturnValue(pathname);
    render(<MainNav navItems={WITH_HOME} />);

    return ['Home', 'Services', 'Work', 'About'].map((name) => link(name).getAttribute('aria-current'));
  };

  it('names Home as the current page on the home page', () => {
    expect(currentAt('/')).toEqual(['page', null, null, null]);
  });

  it('names Home as current on the first paint in production', () => {
    expect(currentAt('/index')).toEqual(['page', null, null, null]);
  });

  it('leaves Home unlit on every page below it', () => {
    expect(currentAt('/work/north-carolina-pro-services')).toEqual([null, null, 'page', null]);
  });

  it('draws the glow behind Home in the server HTML of the home page', () => {
    vi.mocked(usePathname).mockReturnValue('/index');

    const html = renderToStaticMarkup(<MainNav navItems={WITH_HOME} />);

    expect([...html.matchAll(/<li[^>]*>/g)].map(([tag]) => tag.includes('before:nav-glow'))).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
});

/** What a link shows of where it opens: its target, its `rel`, how many up-right arrows. */
const opening = (anchor: HTMLElement): (string | number | null)[] => [
  anchor.getAttribute('target'),
  anchor.getAttribute('rel'),
  anchor.querySelectorAll('svg.lucide-arrow-up-right').length,
];

// Owner rule (2026-11-21): an outside link opens in a new tab and ends in the up-right arrow, in the nav too.
describe('MainNav with an outside link among its items', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  const renderWithOutside = (): void => {
    vi.mocked(usePathname).mockReturnValue('/');
    render(<MainNav navItems={[...NAV, { label: 'Portfolio', href: 'https://mkelley33.com' }]} />);
  };

  it('opens it in a new tab, closed by the arrow', () => {
    renderWithOutside();

    expect(opening(screen.getByRole('link', { name: 'Portfolio (opens in a new tab)' }))).toEqual([
      '_blank',
      'noopener',
      1,
    ]);
  });

  it('keeps the pages of this site in this tab', () => {
    renderWithOutside();

    expect(['Services', 'Work', 'About'].map((name) => opening(link(name)))).toEqual(
      Array.from({ length: 3 }, () => [null, null, 0])
    );
  });

  it('draws it like the links beside it', () => {
    renderWithOutside();

    expect(screen.getByRole('link', { name: /^Portfolio/ })).toHaveClass('font-medium', 'text-white');
  });
});
