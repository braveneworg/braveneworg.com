/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { expect, type Page, test } from '@playwright/test';

import { sitemapPaths } from './sitemap';

/** The narrowest board: where a heading wraps soonest, and its arrow with it. */
const PHONE = { width: 390, height: 844 };

/** `--color-accent`, as the browser reports it. */
const ACCENT = 'rgb(29, 95, 214)';

/** What a route may take: the budget a test of its own would get. */
const ROUTE_BUDGET_MS = 30_000;

interface HeadingLinkFault {
  heading: string;
  fault: string;
}

/**
 * Owner rule (2026-11-15): every link in a heading is blue and not underlined
 * until the pointer is on it, and a heading that is a link ends in an arrow.
 * The arrow has to stand on the line of the heading's last word: an arrow
 * alone on a line of its own reads as a stray mark, and only a rendered page
 * can show where a line broke.
 */
const headingLinkFaults = (page: Page, accent: string): Promise<{ found: number; faults: HeadingLinkFault[] }> =>
  page.evaluate(async (blue) => {
    await document.fonts.ready;

    /**
     * The box of the last letter the link shows: the end of the heading's last word. A heading that is an
     * outside link ends in words only a screen reader hears; they are not shown, so they are not the last word.
     */
    const lastLetterBox = (link: HTMLAnchorElement): DOMRect | null => {
      const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
      const texts: Node[] = [];

      while (walker.nextNode()) {
        texts.push(walker.currentNode);
      }

      const lastText = texts.findLast(
        ({ textContent, parentElement }) => Boolean(textContent?.trim()) && !parentElement?.closest('.sr-only')
      );

      if (lastText === undefined) {
        return null;
      }

      const length = lastText.textContent?.trimEnd().length ?? 0;
      const lastLetter = document.createRange();

      lastLetter.setStart(lastText, length - 1);
      lastLetter.setEnd(lastText, length);

      return lastLetter.getBoundingClientRect();
    };

    /** Whether the arrow has left the line of the last word, or run into it. */
    const arrowStrays = (link: HTMLAnchorElement, arrow: Element): boolean => {
      const letter = lastLetterBox(link);
      const { top, height, left } = arrow.getBoundingClientRect();
      const middle = top + height / 2;

      return letter === null || middle < letter.top || middle > letter.bottom || left < letter.right;
    };

    const faultsOf = (link: HTMLAnchorElement): HeadingLinkFault[] => {
      const heading = link.textContent.trim();
      const { color, textDecorationLine } = getComputedStyle(link);
      const arrow = link.querySelector('svg');
      // A link among a heading's other words is not the heading: it carries no arrow.
      const isTheHeading = [...(link.parentElement?.childNodes ?? [])].every(
        ({ nodeType, textContent }) => nodeType !== Node.TEXT_NODE || !textContent?.trim()
      );

      const checks: [boolean, string][] = [
        [color !== blue, `is ${color}`],
        [textDecorationLine !== 'none', 'is underlined at rest'],
        [isTheHeading && arrow === null, 'has no arrow'],
        [arrow !== null && arrowStrays(link, arrow), 'has its arrow off the line of its last word'],
      ];

      return checks.filter(([failed]) => failed).map(([, fault]) => ({ heading, fault }));
    };

    const links = [...document.querySelectorAll<HTMLAnchorElement>('main :is(h1, h2, h3, h4, h5, h6) a')].filter(
      (link) => link.getBoundingClientRect().width > 0
    );

    return { found: links.length, faults: links.flatMap(faultsOf) };
  }, accent);

test.use({ viewport: PHONE });

test('every heading link is blue, not underlined at rest, and keeps its arrow beside its last word', async ({
  page,
  request,
}) => {
  const paths = await sitemapPaths(request);
  const failures: string[] = [];
  let headingLinks = 0;

  expect(paths.length).toBeGreaterThan(0);

  // One test walks every route, so its budget grows with the list.
  test.setTimeout(paths.length * ROUTE_BUDGET_MS);

  for (const path of paths) {
    await test.step(path, async () => {
      await page.goto(path);
      const { found, faults } = await headingLinkFaults(page, ACCENT);

      headingLinks += found;
      failures.push(...faults.map(({ heading, fault }) => `${path}: "${heading}" ${fault}`));
    });
  }

  // The packages and the case studies are heading links: a walk that met none looked in the wrong place.
  expect({ failures, met: headingLinks > 0 }).toEqual({ failures: [], met: true });
});

test('a heading link is underlined under the pointer', async ({ page }) => {
  await page.goto('/services');

  const link = page.locator('main h3 a').first();

  await link.hover();

  await expect(link).toHaveCSS('text-decoration-line', 'underline');
});
