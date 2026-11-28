/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { headers } from 'next/headers';

import { render, screen } from '@testing-library/react';
import type { ResolvingMetadata } from 'next';

import { AuditForm } from '@/components/forms/audit-form';
import { AuditsFull } from '@/components/forms/audits-full';
import { auditCheckoutSettings } from '@/lib/audit-checkout-settings';
import { PagesRepository } from '@/lib/repositories/PagesRepository';
import { AuditCapacityService } from '@/lib/services/AuditCapacityService';

import AuditPage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));
vi.mock('@/lib/audit-checkout-settings', () => ({ auditCheckoutSettings: vi.fn() }));
vi.mock('@/lib/services/AuditCapacityService', () => ({ AuditCapacityService: { full: vi.fn() } }));
vi.mock('@/components/forms/audit-form', () => ({ AuditForm: vi.fn(() => <form aria-label="Audit request" />) }));
vi.mock('@/components/forms/audits-full', () => ({
  AuditsFull: vi.fn(() => <form aria-label="Join the waitlist" />),
}));

const FULL = { heading: 'Audits are full right now', message: 'Every audit slot is taken. Leave your email.' };

const propsFor = (searchParams: Record<string, string | string[]>): PageProps<'/audit'> =>
  ({ params: Promise.resolve({}), searchParams: Promise.resolve(searchParams) }) as PageProps<'/audit'>;

const formProps = (): Parameters<typeof AuditForm>[0] => {
  const props = vi.mocked(AuditForm).mock.calls[0]?.[0];

  if (props === undefined) {
    throw new Error('AuditForm was not rendered');
  }

  return props;
};

// What Next hands `generateMetadata`: the route's props, then the metadata
// the segments above resolved, the site card in it.
const SITE_CARD = [{ url: 'https://braveneworg.test/opengraph-image.png', width: 1200, height: 630 }];
const PROPS = { params: Promise.resolve({}), searchParams: Promise.resolve({}) } as PageProps<'/audit'>;
const PARENT = Promise.resolve({ openGraph: { images: SITE_CARD } }) as unknown as ResolvingMetadata;

describe('Audit page', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', '1x00000000000000000000AA');
    vi.mocked(PagesRepository.findBySlug).mockResolvedValue({
      id: 'p5',
      slug: 'audit',
      title: 'Request a website audit',
      layout: [{ id: 'b1', blockType: 'hero', heading: 'Request a website audit' }],
      updatedAt: '',
      createdAt: '',
    });
    vi.mocked(headers).mockResolvedValue(new Headers({ referer: 'https://google.com/', 'x-nonce': 'n0nce' }));
    vi.mocked(auditCheckoutSettings).mockResolvedValue({ publishableKey: 'pk_test_placeholder', amount: 250 });
    vi.mocked(AuditCapacityService.full).mockResolvedValue(null);
  });

  // Decision: while every audit slot is held the audit form is closed, and
  // the page takes a waitlist entry in its place. The page's own copy stays.
  describe('while audits are full', () => {
    beforeEach(() => {
      vi.mocked(AuditCapacityService.full).mockResolvedValue(FULL);
    });

    it('keeps the page from the CMS and offers the waitlist in place of the audit form', async () => {
      render(await AuditPage(propsFor({})));

      expect({
        heading: screen.getByRole('heading', { level: 1 }).textContent,
        forms: screen.getAllByRole('form').map((form) => form.getAttribute('aria-label')),
        auditForm: vi.mocked(AuditForm).mock.calls.length,
      }).toEqual({ heading: 'Request a website audit', forms: ['Join the waitlist'], auditForm: 0 });
    });

    it('shows the owner’s heading and message, and hands the waitlist form the site key and the nonce', async () => {
      render(await AuditPage(propsFor({})));

      expect(vi.mocked(AuditsFull).mock.calls[0]?.[0]).toEqual({
        heading: FULL.heading,
        message: FULL.message,
        turnstileSiteKey: '1x00000000000000000000AA',
        nonce: 'n0nce',
      });
    });
  });

  it('offers no waitlist while a slot is free', async () => {
    render(await AuditPage(propsFor({})));

    expect(AuditsFull).not.toHaveBeenCalled();
  });

  it('hands the form what the pay button needs', async () => {
    render(await AuditPage(propsFor({})));

    expect(formProps().checkout).toEqual({ publishableKey: 'pk_test_placeholder', amount: 250 });
  });

  it('renders without Stripe settings, so a missing key never breaks the page', async () => {
    vi.mocked(auditCheckoutSettings).mockResolvedValue(undefined);

    render(await AuditPage(propsFor({})));

    expect(formProps().checkout).toBeUndefined();
  });

  it('renders the audit page from the CMS, with the form', async () => {
    render(await AuditPage(propsFor({})));

    expect([
      screen.getByRole('heading', { level: 1 }).textContent,
      screen.getByRole('form').getAttribute('aria-label'),
    ]).toEqual(['Request a website audit', 'Audit request']);
  });

  it('fills the source from the UTM parameters and the referer header', async () => {
    render(await AuditPage(propsFor({ utm_source: 'google', utm_campaign: ['audit', 'ignored'], other: 'x' })));

    expect(formProps().source).toEqual({
      utm_source: 'google',
      utm_campaign: 'audit',
      referrer: 'https://google.com/',
    });
  });

  it('passes the site key and the CSP nonce to the form for Turnstile', async () => {
    render(await AuditPage(propsFor({})));

    expect({ siteKey: formProps().turnstileSiteKey, nonce: formProps().nonce }).toEqual({
      siteKey: '1x00000000000000000000AA',
      nonce: 'n0nce',
    });
  });

  it('renders without Turnstile settings, so a missing key never breaks the page', async () => {
    vi.stubEnv('NEXT_PUBLIC_TURNSTILE_SITE_KEY', undefined);
    vi.mocked(headers).mockResolvedValue(new Headers());

    render(await AuditPage(propsFor({})));

    expect({ siteKey: formProps().turnstileSiteKey, nonce: formProps().nonce }).toEqual({
      siteKey: '',
      nonce: undefined,
    });
  });

  it('leaves the source empty when the visitor came straight in', async () => {
    vi.mocked(headers).mockResolvedValue(new Headers());

    render(await AuditPage(propsFor({})));

    expect(formProps().source).toEqual({});
  });

  it('is titled from the CMS page', async () => {
    expect((await generateMetadata(PROPS, PARENT)).title).toBe('Request a website audit');
  });

  // A page's own `openGraph` replaces the layout's, so the page carries the card on.
  it('shows the site card on a shared link', async () => {
    expect((await generateMetadata(PROPS, PARENT)).openGraph).toMatchObject({ images: SITE_CARD });
  });
});
