/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { devices, expect, type Locator, type Page, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/** The narrowest board: where a line wraps soonest, and an arrow with it. */
const PHONE = { width: 390, height: 844 };

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

/** The bubble waits 300ms under a pointer and fades in over 120ms. */
const SHOWN = { timeout: 2000 };

/** Longer than the bubble's whole fade: a bubble that was closing has closed. */
const SETTLED_MS = 400;

/** A page whose copy cites other sites: the privacy policy links each provider's own policy. */
const PAGE_WITH_OUTSIDE_LINKS = '/privacy';

interface LinkFault {
  link: string;
  fault: string;
}

interface Walk {
  outside: number;
  inside: number;
  faults: LinkFault[];
}

/**
 * Owner rule (2026-11-21): an outside link, a link to a web address on
 * another site, always opens in a new tab and ends in exactly one up-right
 * arrow, with the words a screen reader hears and the bubble a pointer shows.
 * A link to this site, a phone number or an email address never does any of
 * it. The rule is about every link the site draws, whoever entered its
 * address and wherever it stands, so it is checked on the rendered page: the
 * browser says where each link leads.
 */
const walkLinks = (page: Page): Promise<Walk> =>
  page.evaluate(async (): Promise<Walk> => {
    await document.fonts.ready;

    const bare = (hostname: string): string => hostname.replace(/^www\./, '');
    const isOutside = ({ protocol, hostname }: HTMLAnchorElement): boolean =>
      (protocol === 'http:' || protocol === 'https:') && bare(hostname) !== bare(location.hostname);

    /** The box of the last letter the link shows. The words only a screen reader hears are not shown. */
    const lastLetterBox = (link: HTMLAnchorElement): DOMRect | null => {
      const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
      const shown: Node[] = [];

      while (walker.nextNode()) {
        const { currentNode } = walker;

        if (currentNode.textContent?.trim() && !currentNode.parentElement?.closest('.sr-only')) {
          shown.push(currentNode);
        }
      }

      const lastText = shown.at(-1);

      if (lastText === undefined) {
        return null;
      }

      const length = lastText.textContent?.trimEnd().length ?? 0;
      const lastLetter = document.createRange();

      lastLetter.setStart(lastText, length - 1);
      lastLetter.setEnd(lastText, length);

      return lastLetter.getBoundingClientRect();
    };

    /** Whether the arrow has left the line of the link's last word, or run into it. */
    const arrowStrays = (link: HTMLAnchorElement, arrow: Element): boolean => {
      const letter = lastLetterBox(link);
      const { top, height, left } = arrow.getBoundingClientRect();
      const middle = top + height / 2;

      return letter === null || middle < letter.top || middle > letter.bottom || left < letter.right;
    };

    const outsideFaults = (link: HTMLAnchorElement): string[] => {
      const arrows = link.querySelectorAll('svg.lucide-arrow-up-right');
      const [arrow] = arrows;
      const mark = link.querySelector('[data-tip]');
      const bubble = mark === null ? '' : getComputedStyle(mark, '::after').content;
      // In running text the arrow stands on the line of the last word. A button centres it beside its label.
      const inText = link.getBoundingClientRect().width > 0 && getComputedStyle(link).display === 'inline';

      const checks: [boolean, string][] = [
        [link.target !== '_blank', 'does not open in a new tab'],
        [!link.relList.contains('noopener'), 'hands the other site this tab (no noopener)'],
        [arrows.length !== 1, `shows ${arrows.length} up-right arrows`],
        [link.querySelectorAll('svg.lucide-arrow-right').length > 0, 'shows a right arrow beside the up-right one'],
        [!link.textContent.endsWith(' (opens in a new tab)'), 'does not tell a screen reader it opens in a new tab'],
        [mark?.getAttribute('aria-hidden') !== 'true', 'reads its arrow and bubble to a screen reader'],
        [bubble !== '"Opens in a new tab"', `has the bubble ${bubble || 'missing'}`],
        [inText && arrow !== undefined && arrowStrays(link, arrow), 'has its arrow off the line of its last word'],
      ];

      return checks.filter(([failed]) => failed).map(([, fault]) => fault);
    };

    const insideFaults = (link: HTMLAnchorElement): string[] => {
      const checks: [boolean, string][] = [
        [link.target === '_blank', 'opens a new tab though it stays on this site'],
        [link.querySelector('svg.lucide-arrow-up-right, [data-tip]') !== null, 'carries the outside link’s arrow'],
      ];

      return checks.filter(([failed]) => failed).map(([, fault]) => fault);
    };

    const links = [...document.querySelectorAll<HTMLAnchorElement>('a[href]')];
    const outside = links.filter(isOutside);
    const faultsOf = (link: HTMLAnchorElement): LinkFault[] =>
      (isOutside(link) ? outsideFaults(link) : insideFaults(link)).map((fault) => ({
        link: `${link.textContent.trim().slice(0, 60)} → ${link.getAttribute('href')}`,
        fault,
      }));

    return { outside: outside.length, inside: links.length - outside.length, faults: links.flatMap(faultsOf) };
  });

/** How the bubble of a link is drawn right now: shown or hidden, and where. */
interface Bubble {
  /** The bubble has begun to show: under a pointer that is after its 300ms wait, on keyboard focus at once. */
  showing: boolean;
  /** The bubble is fully drawn, its fade over. */
  shown: boolean;
  /** How long the bubble waits before it begins to show, as the stylesheet states it for the link's present state. */
  wait: string;
  /** The bubble's box lies inside the screen. */
  onScreen: boolean;
  /** Nothing is painted over the bubble's middle: the link itself is what a pointer meets there. */
  onTop: boolean;
  side: string | null;
  below: boolean;
}

const bubbleOf = (link: Locator): Promise<Bubble> =>
  link.evaluate((anchor): Bubble => {
    const mark = anchor.querySelector<HTMLElement>('[data-tip]');

    if (mark === null) {
      throw new Error('the link has no arrow box to hang a bubble on');
    }

    const { visibility, opacity, width, height, transitionDelay } = getComputedStyle(mark, '::after');
    const box = mark.getBoundingClientRect();
    const [wide, tall] = [Number.parseFloat(width), Number.parseFloat(height)];
    const side = mark.getAttribute('data-tip-side');
    const below = mark.hasAttribute('data-tip-below');
    const left = side === 'start' ? box.left : box.right - wide;
    const top = below ? box.bottom : box.top - tall;
    const middle = document.elementFromPoint(left + wide / 2, top + tall / 2);

    return {
      showing: visibility === 'visible',
      shown: visibility === 'visible' && opacity === '1',
      wait: transitionDelay,
      onScreen: left >= 0 && top >= 0 && left + wide <= innerWidth && top + tall <= innerHeight,
      onTop: middle !== null && anchor.contains(middle),
      side,
      below,
    };
  });

/** The first outside link in the page's own copy. */
const outsideLinkInCopy = (page: Page): Locator => page.locator('main a[target="_blank"]').first();

test.describe('on every sitemap route', () => {
  test.use({ viewport: PHONE });

  test('every outside link opens a new tab behind one up-right arrow, and no other link does', async ({
    page,
    request,
  }) => {
    const paths = await sitemapPaths(request);
    const failures: string[] = [];
    let outside = 0;
    let inside = 0;

    expect(paths.length).toBeGreaterThan(0);

    // One test walks every route, so its budget grows with the list.
    test.setTimeout(paths.length * ROUTE_BUDGET_MS);

    for (const path of paths) {
      await test.step(path, async () => {
        await page.goto(path);
        const walk = await walkLinks(page);

        outside += walk.outside;
        inside += walk.inside;
        failures.push(...walk.faults.map(({ link, fault }) => `${path}: "${link}" ${fault}`));
      });
    }

    // The footer links another site on every page, and every page links this one: a walk that met
    // neither kind looked in the wrong place.
    expect({ failures, metOutside: outside > 0, metInside: inside > 0 }).toEqual({
      failures: [],
      metOutside: true,
      metInside: true,
    });
  });
});

test.describe('the bubble', () => {
  test('stays hidden until the pointer rests on the link, then says where the link opens', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    const link = outsideLinkInCopy(page);

    await link.scrollIntoViewIfNeeded();

    const atRest = await bubbleOf(link);

    await link.hover();

    // Under a pointer the bubble waits 300ms. The wait is read from the style, not timed: a slow machine
    // cannot be late for it.
    const { wait } = await bubbleOf(link);

    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ shown: true, onScreen: true, onTop: true });
    expect([atRest.showing, wait]).toEqual([false, '0.3s, 0.3s']);
  });

  test('hides again when the pointer leaves', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    const link = outsideLinkInCopy(page);

    await link.hover();
    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ shown: true });
    await page.getByRole('heading', { level: 1 }).hover();

    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ showing: false });
  });

  // The bubble is CSS content, and CSS content counts toward a link's accessible name unless it is hidden from
  // it. Without `aria-hidden` on the arrow's box the name computed here ends "… Opens in a new tab". With it,
  // the name is the link's words and the hidden ones: the message is heard once.
  test('is never read to a screen reader, which hears the link’s hidden words instead', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    const link = outsideLinkInCopy(page);
    const words = await link.evaluate((anchor) => anchor.firstChild?.textContent ?? '');

    await link.hover();
    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ shown: true });

    await expect(link).toHaveAccessibleName(`${words} (opens in a new tab)`);
  });

  // WCAG 1.4.13: what shows on hover can be pointed at without it closing.
  test('stays open while the pointer moves onto it', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    const link = outsideLinkInCopy(page);

    await link.hover();
    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ shown: true });

    const arrow = await link.locator('[data-tip]').boundingBox();

    // From the arrow up into the bubble that hangs above it.
    await page.mouse.move((arrow?.x ?? 0) + (arrow?.width ?? 0) / 2, (arrow?.y ?? 0) - 10, { steps: 5 });
    // A bubble the pointer had left would be gone by now.
    await page.waitForTimeout(SETTLED_MS);

    expect(await bubbleOf(link)).toMatchObject({ shown: true });
  });

  test('shows at once on keyboard focus, and Escape hides it until the link is visited again', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    // The footer's last outside link, reached by Tab from the link before it.
    const links = page.locator('footer a[href]');
    const index = await links.evaluateAll((anchors) =>
      anchors.findLastIndex((anchor) => (anchor as HTMLAnchorElement).target === '_blank')
    );
    const link = links.nth(index);

    await links.nth(index - 1).focus();
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();

    // No wait on focus: the bubble has begun to show by the time the key comes back.
    const onFocus = await bubbleOf(link);

    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ shown: true, onScreen: true, onTop: true });
    await page.keyboard.press('Escape');

    const afterEscape = await bubbleOf(link);

    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');

    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ shown: true });
    expect([onFocus.showing, onFocus.wait, afterEscape.showing]).toEqual([true, '0s', false]);
  });

  // WCAG 1.4.13: what shows on hover can be dismissed without moving the pointer.
  test('hides on Escape under the pointer, and shows again on the next visit', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    const link = outsideLinkInCopy(page);

    await link.hover();
    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ shown: true });
    await page.keyboard.press('Escape');

    const afterEscape = await bubbleOf(link);

    await page.getByRole('heading', { level: 1 }).hover();
    await link.hover();

    await expect.poll(() => bubbleOf(link), SHOWN).toMatchObject({ shown: true });
    expect(afterEscape.showing).toBe(false);
  });

  /**
   * Moves a copy of the page's first outside link to a fixed place on the
   * screen. The copy is the site's own markup under the site's own styles and
   * script; only where it stands is the test's.
   */
  const standCopyAt = async (page: Page, left: number, top: number): Promise<Locator> => {
    await outsideLinkInCopy(page).evaluate(
      (anchor, place) => {
        const copy = anchor.cloneNode(true) as HTMLAnchorElement;

        copy.dataset.copy = '';
        copy.style.position = 'fixed';
        copy.style.left = `${place.left}px`;
        copy.style.top = `${place.top}px`;
        copy.style.zIndex = '30';
        anchor.after(copy);
      },
      { left, top }
    );

    return page.locator('a[data-copy]');
  };

  test('turns to start at the arrow where it would run off the left of the screen', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    const link = await standCopyAt(page, 4, 300);

    await link.evaluate((anchor) => {
      // A short link: its arrow stands within a bubble's width of the left edge.
      anchor.firstChild?.replaceWith('x');
    });
    await link.hover();

    await expect
      .poll(() => bubbleOf(link), SHOWN)
      .toMatchObject({ shown: true, side: 'start', onScreen: true, onTop: true });
  });

  // The header's frosted strip hangs 17px below its foot and is painted over the page. A link 30px under the
  // foot has room for its bubble above the strip's top edge but not below its bottom one.
  test('hangs below the arrow where it would rise behind the pinned header or its frosted strip', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    const headerFoot = await page.locator('header').evaluate((header) => header.getBoundingClientRect().bottom);
    const link = await standCopyAt(page, 400, headerFoot + 30);

    await link.hover();

    await expect
      .poll(() => bubbleOf(link), SHOWN)
      .toMatchObject({ shown: true, below: true, onScreen: true, onTop: true });
  });
});

test.describe('on a touch screen', () => {
  // The device's own viewport, touch and user agent: nothing there can hover.
  const { defaultBrowserType: _browser, ...phone } = devices['Pixel 7'];

  test.use(phone);

  // Owner decision: a touch screen gets the arrow alone. A tap follows the link; it must not leave a bubble behind.
  test('shows the arrow and never the bubble', async ({ page }) => {
    await page.goto(PAGE_WITH_OUTSIDE_LINKS);

    const link = outsideLinkInCopy(page);
    const cannotHover = await page.evaluate(() => matchMedia('(hover: none)').matches);

    await link.scrollIntoViewIfNeeded();
    await link.hover();
    // Past the 300ms wait and the fade: a bubble that was coming would be here by now.
    await page.waitForTimeout(600);

    expect([cannotHover, await link.locator('svg.lucide-arrow-up-right').count(), await bubbleOf(link)]).toEqual([
      true,
      1,
      expect.objectContaining({ showing: false }),
    ]);
  });
});
