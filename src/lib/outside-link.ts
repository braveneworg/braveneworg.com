/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** The two schemes that open a web page. `tel:`, `mailto:` and the rest open no site at all. */
const WEB_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:']);

const WWW = /^www\./;

/** Stands in for the site's address where none is configured: no real address is on this host. */
const NO_SITE = 'https://site.invalid';

/** A host without its `www.`: production serves `www` and redirects the bare domain, and both name the site. */
const bareHost = (hostname: string): string => hostname.replace(WWW, '');

/**
 * The address this site is served on, from `NEXT_PUBLIC_SERVER_URL`. Read
 * when asked, not when the module loads, and spelled out in full so the
 * bundler writes the value into client components too.
 */
const siteAddress = (): string => {
  const address = process.env.NEXT_PUBLIC_SERVER_URL ?? '';

  return URL.canParse(address) ? address : NO_SITE;
};

/**
 * Whether an address is an outside link: a web address on another site. It
 * is the one place that decides, for every link the site draws. A site path,
 * an in-page anchor, a phone number, an email address and a full address
 * that names this site, with or without `www`, are all inside.
 *
 * The address is read as a browser reads it, against the site's own, so
 * `//host/path` is the full address it is and a bare word is a path.
 */
export const isOutsideLink = (href: string): boolean => {
  const site = siteAddress();

  if (!URL.canParse(href, site)) {
    return false;
  }

  const { protocol, hostname } = new URL(href, site);

  return WEB_PROTOCOLS.has(protocol) && bareHost(hostname) !== bareHost(new URL(site).hostname);
};
