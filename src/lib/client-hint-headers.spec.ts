/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { ADMIN_SOURCE, clientHintsForAdminOnly, type HeaderRule } from './client-hint-headers';

/** The rule `withPayload` adds to `headers()`, as `@payloadcms/next` 3.94 writes it. */
const PAYLOAD_RULE: HeaderRule = {
  source: '/:path*',
  headers: [
    { key: 'Accept-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
    { key: 'Vary', value: 'Sec-CH-Prefers-Color-Scheme' },
    { key: 'Critical-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
    { key: 'X-Powered-By', value: 'Next.js, Payload' },
  ],
};

const ROBOTS_RULE: HeaderRule = {
  source: '/:path*',
  headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
};

describe('clientHintsForAdminOnly', () => {
  it('asks for the client hint under the admin', () => {
    expect(clientHintsForAdminOnly([PAYLOAD_RULE])).toContainEqual({
      source: ADMIN_SOURCE,
      headers: [
        { key: 'Accept-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
        { key: 'Vary', value: 'Sec-CH-Prefers-Color-Scheme' },
        { key: 'Critical-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
      ],
    });
  });

  it('leaves the rest of the rule on the paths it had', () => {
    expect(clientHintsForAdminOnly([PAYLOAD_RULE])).toContainEqual({
      source: '/:path*',
      headers: [{ key: 'X-Powered-By', value: 'Next.js, Payload' }],
    });
  });

  it('adds no other rule', () => {
    expect(clientHintsForAdminOnly([PAYLOAD_RULE])).toHaveLength(2);
  });

  it('passes on a rule that asks for no client hint as it was', () => {
    expect(clientHintsForAdminOnly([ROBOTS_RULE, PAYLOAD_RULE])[0]).toBe(ROBOTS_RULE);
  });

  it('keeps a `Vary` that names no client hint where it was', () => {
    const rule: HeaderRule = { source: '/feed.xml', headers: [{ key: 'Vary', value: 'Accept-Encoding' }] };

    expect(clientHintsForAdminOnly([rule])).toEqual([rule]);
  });

  it('reads header names whatever their case', () => {
    const rule: HeaderRule = {
      source: '/:path*',
      headers: [{ key: 'critical-ch', value: 'Sec-CH-Prefers-Color-Scheme' }],
    };

    expect(clientHintsForAdminOnly([rule])).toEqual([{ ...rule, source: ADMIN_SOURCE }]);
  });

  it('drops a rule left with no header', () => {
    const rule: HeaderRule = {
      source: '/:path*',
      headers: [{ key: 'Accept-CH', value: 'Sec-CH-Prefers-Color-Scheme' }],
    };

    expect(clientHintsForAdminOnly([rule]).map(({ source }) => source)).toEqual([ADMIN_SOURCE]);
  });

  it('answers an empty list with an empty list', () => {
    expect(clientHintsForAdminOnly([])).toEqual([]);
  });
});
