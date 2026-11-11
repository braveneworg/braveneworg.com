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
