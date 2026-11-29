/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render, Text } from '@react-email/components';

import { EmailShell } from './email-shell';

const email = (): Promise<string> =>
  render(
    <EmailShell preview="We have your request">
      <Text>Hello there</Text>
    </EmailShell>
  );

describe('EmailShell', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SERVER_URL', 'https://www.braveneworg.com');
  });

  // Email clients strip SVG, so the mark and the name are one PNG, fetched
  // from the site by absolute URL.
  it('heads every email with the logo, fetched from the site', async () => {
    expect(await email()).toMatch(
      /<img[^>]+alt="Brave New Org, LLC"[^>]+src="https:\/\/www\.braveneworg\.com\/imgs\/email-logo\.png"/
    );
  });

  it('shows the logo at the header’s size, on the header’s navy', async () => {
    const html = await email();

    expect({ width: html.match(/width="264"/)?.[0], navy: html.includes('#0b2545') }).toEqual({
      width: 'width="264"',
      navy: true,
    });
  });

  // The site header's letterhead rule: 3px of the orange across the top of the navy band, square-cornered as the
  // header is, with the header's hairline under the band. Orange since 3e · 2.
  it('opens with the orange letterhead rule over the navy band', async () => {
    const header = (await email()).match(/<table[^>]*style="[^"]*background-color:#0b2545[^"]*"/)?.[0] ?? '';

    expect({
      rule: header.includes('border-top:3px solid #f97316'),
      hairline: header.includes('border-bottom:1px solid #4a6a99'),
      square: header.includes('border-radius:0'),
    }).toEqual({ rule: true, hairline: true, square: true });
  });

  it('sets the preview text and the language', async () => {
    const html = await email();

    expect({ lang: html.includes('lang="en"'), preview: html.includes('We have your request') }).toEqual({
      lang: true,
      preview: true,
    });
  });

  it('wraps the body in the site’s type and colours', async () => {
    const html = await email();

    expect({
      text: html.includes('Hello there'),
      font: html.includes('IBM Plex Sans'),
      ink: html.includes('#0b2545'),
    }).toEqual({ text: true, font: true, ink: true });
  });

  // Decision: the legal name everywhere but the header brand, and a way back to the site.
  it('signs off with the legal name and a link to the site', async () => {
    const text = await render(
      <EmailShell preview="x">
        <Text>Body</Text>
      </EmailShell>,
      { plainText: true }
    );

    expect(text).toContain('Brave New Org, LLC · Wake Forest, North Carolina · www.braveneworg.com');
  });
});
