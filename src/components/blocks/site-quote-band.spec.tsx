/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';

import { quoteBandExample } from './quote-band.example';
import { SiteQuoteBand } from './site-quote-band';

vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { siteSettings: vi.fn() } }));

describe('SiteQuoteBand', () => {
  beforeEach(() => {
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({
      phone: '(919) 555-0142',
      email: 'hello@example.com',
    } as Awaited<ReturnType<typeof GlobalsRepository.siteSettings>>);
  });

  // The band stores neither: a change in Site settings reaches every band.
  it('draws the quote band with the phone and the public email from Site settings', async () => {
    render(await SiteQuoteBand(quoteBandExample));

    expect(
      screen
        .getAllByRole('link')
        .slice(1)
        .map((link) => link.getAttribute('href'))
    ).toEqual(['tel:+19195550142', 'mailto:hello@example.com']);
  });

  it('keeps the block’s own sentence', async () => {
    render(await SiteQuoteBand(quoteBandExample));

    expect(screen.getByRole('region', { name: 'Request a quote' })).toHaveTextContent('tell us what you want');
  });
});
