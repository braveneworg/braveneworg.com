/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

/** A rule of `headers()` in `next.config.ts`. */
export interface HeaderRule {
  source: string;
  headers: { key: string; value: string }[];
}

/** Payload's admin: the dashboard itself and every path under it. */
export const ADMIN_SOURCE = '/admin/:path*';

/** The two headers that ask a browser for client hints: which to send, and which it must not go without. */
const ASKS_FOR_HINTS = new Set(['accept-ch', 'critical-ch']);

/** Every client hint is a request header named `Sec-CH-…`. */
const NAMES_A_HINT = /\bsec-ch-/i;

/** A header that asks for a client hint, or a `Vary` that splits a cache on one. */
const isAboutClientHints = ({ key, value }: HeaderRule['headers'][number]): boolean => {
  const name = key.toLowerCase();

  return ASKS_FOR_HINTS.has(name) || (name === 'vary' && NAMES_A_HINT.test(value));
};

/**
 * The header rules with every client-hint header moved to the admin's paths.
 *
 * `withPayload` adds one rule for every path of the site: `Accept-CH`,
 * `Vary` and `Critical-CH`, each naming `Sec-CH-Prefers-Color-Scheme`, so
 * the admin can render in the visitor's colour scheme on its first response.
 * `Critical-CH` tells a browser that a response made without the hint is not
 * good enough: Chrome drops the response it has, and asks for the page again
 * with the hint. It remembers the answer for the origin, so this is the
 * price of a first visit, and of every Lighthouse run. The site reads the
 * hint nowhere, so every first visit waited for the server twice for nothing.
 *
 * The admin keeps all three. A header of the same rule that is not about
 * client hints stays on the paths the rule named.
 */
export const clientHintsForAdminOnly = (rules: readonly HeaderRule[]): HeaderRule[] =>
  rules.flatMap((rule) => {
    const hints = rule.headers.filter(isAboutClientHints);

    if (hints.length === 0) {
      return [rule];
    }

    const others = rule.headers.filter((header) => !isAboutClientHints(header));

    return [
      ...(others.length > 0 ? [{ ...rule, headers: others }] : []),
      { ...rule, source: ADMIN_SOURCE, headers: hints },
    ];
  });
