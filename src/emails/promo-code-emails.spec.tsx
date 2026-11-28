/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render } from '@react-email/components';

import { PromoCodeEmail } from './promo-code';
import { PromoCodeRequestedEmail } from './promo-code-requested';

const OFFERED = { code: 'EAKWTMC', percent: 33, tiered: true };

describe('PromoCodeEmail', () => {
  it('sets the code apart in large type, labelled', async () => {
    const html = await render(<PromoCodeEmail {...OFFERED} />);

    expect(html).toMatch(/Your promo code[\s\S]*font-size:\s*40px[\s\S]*EAKWTMC/);
  });

  it('says what the code takes off right now', async () => {
    const text = await render(<PromoCodeEmail {...OFFERED} />, { plainText: true });

    expect(text).toContain('Right now it takes 33% off the website audit.');
  });

  // A tiered code steps down as it is used; the reader should know the
  // number is today's, not a promise.
  it('warns that a tiered code steps down', async () => {
    const text = await render(<PromoCodeEmail {...OFFERED} />, { plainText: true });

    expect(text).toContain('The discount steps down as the code is used, so the sooner you use it, the more it saves.');
  });

  it('makes no such warning for a flat code', async () => {
    const text = await render(<PromoCodeEmail {...OFFERED} tiered={false} />, { plainText: true });

    expect(text).not.toContain('steps down');
  });

  it('tells the reader where to enter it', async () => {
    const text = await render(<PromoCodeEmail {...OFFERED} />, { plainText: true });

    expect(text).toContain('Enter it in the promo code field when you request your website audit');
  });
});

describe('PromoCodeRequestedEmail', () => {
  it('tells the owner who asked and what they were sent', async () => {
    const text = await render(<PromoCodeRequestedEmail email="pat@example.com" {...OFFERED} />, { plainText: true });

    expect(text).toContain('pat@example.com asked for a promo code and was sent EAKWTMC (33% off right now).');
  });

  // Nothing is stored, so the email has to say so.
  it('says the email is the only record', async () => {
    const text = await render(<PromoCodeRequestedEmail email="pat@example.com" {...OFFERED} />, { plainText: true });

    expect(text).toContain('This email is the only record: nothing is kept in the admin.');
  });
});

describe('the promo code emails', () => {
  it('both wear the branded shell', async () => {
    const rendered = await Promise.all([
      render(<PromoCodeEmail {...OFFERED} />),
      render(<PromoCodeRequestedEmail email="pat@example.com" {...OFFERED} />),
    ]);

    expect(rendered.map((html) => html.includes('alt="Brave New Org, LLC"'))).toEqual([true, true]);
  });
});
