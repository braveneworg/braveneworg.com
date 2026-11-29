/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { isOutsideLink } from './outside-link';

describe('isOutsideLink', () => {
  // The spec states the one variable the function reads: the host this site is served on.
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(['https://www.linkedin.com/in/someone', 'https://webaim.org/projects/million/', 'https://maps.app.goo.gl/x'])(
    'calls %j an outside link: an address on another site',
    (href) => {
      expect(isOutsideLink(href)).toBe(true);
    }
  );

  // The link fields refuse plain `http:`, but the rich text editor takes it, and it leaves the site all the same.
  it('calls an insecure address on another site an outside link too', () => {
    expect(isOutsideLink('http://example.com/page')).toBe(true);
  });

  it.each(['/', '/audit', '/work/north-carolina-pro-services', '/services?package=launch#faq'])(
    'keeps the site path %j inside',
    (href) => {
      expect(isOutsideLink(href)).toBe(false);
    }
  );

  it.each(['#main', 'tel:+19195550100', 'mailto:web@example.com', 'sms:+19195550100'])(
    'keeps %j inside: it opens no other site',
    (href) => {
      expect(isOutsideLink(href)).toBe(false);
    }
  );

  // Production serves `www` and redirects the bare domain to it; either spelling names this site.
  it.each(['https://www.braveneworg.com/audit', 'https://braveneworg.com/audit', 'https://BraveNewOrg.com'])(
    'keeps %j inside: a full address that names this site',
    (href) => {
      expect(isOutsideLink(href)).toBe(false);
    }
  );

  it('reads a site served on the bare domain the same way', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://braveneworg.com');

    expect([isOutsideLink('https://www.braveneworg.com/audit'), isOutsideLink('https://example.com')]).toEqual([
      false,
      true,
    ]);
  });

  it('tells this site from another on the same machine by the host, not the port', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'http://localhost:3000');

    expect([isOutsideLink('http://localhost:3000/audit'), isOutsideLink('https://www.braveneworg.com/audit')]).toEqual([
      false,
      true,
    ]);
  });

  // A subdomain is another site: only `www` is this one's other name.
  it('calls a subdomain of this site an outside link', () => {
    expect(isOutsideLink('https://status.braveneworg.com')).toBe(true);
  });

  // `//host/path` is a full address in a browser, whatever it looks like.
  it('calls a scheme-relative address on another host an outside link', () => {
    expect(isOutsideLink('//example.com/page')).toBe(true);
  });

  it('calls every full web address an outside link when the site has no address of its own', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', '');

    expect([isOutsideLink('https://example.com'), isOutsideLink('/audit')]).toEqual([true, false]);
  });

  it('does the same when the site’s address is not set at all', () => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', undefined);

    expect([isOutsideLink('https://example.com'), isOutsideLink('/audit')]).toEqual([true, false]);
  });

  it.each(['', 'not a link', 'javascript:alert(1)'])('keeps %j inside: it is no web address', (href) => {
    expect(isOutsideLink(href)).toBe(false);
  });

  // An address no browser could follow leads to no other site.
  it.each(['https://', 'https://exa mple.com', 'http://[::1'])('keeps %j inside: it cannot be read', (href) => {
    expect(isOutsideLink(href)).toBe(false);
  });
});
