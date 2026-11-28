/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';

import { render, screen } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { ContactForm } from '@/components/forms/contact-form';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { PagesRepository } from '@/lib/repositories/PagesRepository';

import ContactPage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));
vi.mock('@/lib/repositories/GlobalsRepository', () => ({ GlobalsRepository: { siteSettings: vi.fn() } }));
vi.mock('@/components/forms/contact-form', () => ({ ContactForm: vi.fn(() => <form aria-label="Contact" />) }));

const formProps = (): Parameters<typeof ContactForm>[0] => {
  const props = vi.mocked(ContactForm).mock.calls[0]?.[0];

  if (props === undefined) {
    throw new Error('ContactForm was not rendered');
  }

  return props;
};

// What Next hands `generateMetadata`: the route's props, then the metadata
// the segments above resolved, the site card in it.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PROPS = { params: Promise.resolve({}), searchParams: Promise.resolve({}) } as PageProps<'/contact'>;
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

describe('Contact page', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p8',
      slug: 'contact',
      title: 'Contact',
      layout: [{ id: 'b1', blockType: 'hero', heading: 'Contact' }],
      updatedAt: '',
      createdAt: '',
    });
    vi.mocked(GlobalsRepository.siteSettings).mockResolvedValue({
      id: 's1',
      businessName: 'Brave New Org, LLC',
      description: '',
      phone: '(919) 555-0100',
      email: 'web@example.com',
      locality: 'Wake Forest',
      region: 'NC',
    });
    vi.mocked(headers).mockResolvedValue(new Headers({ 'x-nonce': 'n0nce' }));
  });

  it('renders the contact page from the CMS, with the form', async () => {
    render(await ContactPage());

    expect([
      screen.getByRole('heading', { level: 1 }).textContent,
      screen.getByRole('form').getAttribute('aria-label'),
    ]).toEqual(['Contact', 'Contact']);
  });

  it('lists the public email and the phone number as links', async () => {
    render(await ContactPage());

    expect([
      screen.getByRole('link', { name: 'web@example.com' }).getAttribute('href'),
      screen.getByRole('link', { name: '(919) 555-0100' }).getAttribute('href'),
    ]).toEqual(['mailto:web@example.com', 'tel:+19195550100']);
  });

  it('passes the site key, the nonce and the fallback channels to the form', async () => {
    render(await ContactPage());

    expect(formProps()).toEqual({
      turnstileSiteKey: '1x00000000000000000000AA',
      nonce: 'n0nce',
      email: 'web@example.com',
      phone: '(919) 555-0100',
    });
  });

  it('renders without Turnstile settings, so a missing key never breaks the page', async () => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', undefined);
    vi.mocked(headers).mockResolvedValue(new Headers());

    render(await ContactPage());

    expect({ siteKey: formProps().turnstileSiteKey, nonce: formProps().nonce }).toEqual({
      siteKey: '',
      nonce: undefined,
    });
  });

  it('is titled from the CMS page', async () => {
    expect((await generateMetadata(PROPS, PARENT)).title).toBe('Contact');
  });

  // A page's own `openGraph` replaces the layout's, so the page carries the card on.
  it('shows the site card on a shared link', async () => {
    expect((await generateMetadata(PROPS, PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });
});
