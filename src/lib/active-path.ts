/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/**
 * Next.js names the root route `/index` internally. Vercel's production
 * server renders the home page under that name: `usePathname()` returns
 * `/index` in the server HTML and at hydration, and `/` only after a client
 * navigation. The site has no page at `/index`, so the spelling means home.
 */
const ROOT_ROUTE_NAME = '/index';

/** The pathname as the browser shows it: `/` for the root route, whatever name the server rendered it under. */
const normalizePathname = (pathname: string): string => (pathname === ROOT_ROUTE_NAME ? '/' : pathname);

/**
 * Whether a nav link points at the current page or at the section the page
 * sits in: `/work` is active on `/work` and on `/work/some-case-study`, but
 * not on `/workshops`. The home link is active on the home page alone, since
 * every path is nested under `/`.
 */
export const isActivePath = (pathname: string, href: string): boolean => {
  const current = normalizePathname(pathname);

  if (href === '/') {
    return current === '/';
  }

  return current === href || current.startsWith(`${href}/`);
};
