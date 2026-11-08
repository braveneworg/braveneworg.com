/**
 * Whether a nav link points at the current page or at the section the page
 * sits in: `/work` is active on `/work` and on `/work/some-case-study`, but
 * not on `/workshops`. The home link is active on the home page alone, since
 * every path is nested under `/`.
 */
export const isActivePath = (pathname: string, href: string): boolean => {
  if (href === '/') {
    return pathname === '/';
  }

  return pathname === href || pathname.startsWith(`${href}/`);
};
