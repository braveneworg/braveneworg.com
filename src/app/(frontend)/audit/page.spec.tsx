import { headers } from 'next/headers';

import { render, screen } from '@testing-library/react';

import { AuditForm } from '@/components/forms/audit-form';
import { auditCheckoutSettings } from '@/lib/audit-checkout-settings';
import { PagesRepository } from '@/lib/repositories/PagesRepository';

import AuditPage, { generateMetadata } from './page';

vi.mock('@/lib/repositories/PagesRepository', () => ({ PagesRepository: { findBySlug: vi.fn() } }));
vi.mock('@/lib/audit-checkout-settings', () => ({ auditCheckoutSettings: vi.fn() }));
vi.mock('@/components/forms/audit-form', () => ({ AuditForm: vi.fn(() => <form aria-label="Audit request" />) }));

const propsFor = (searchParams: Record<string, string | string[]>): PageProps<'/audit'> =>
  ({ params: Promise.resolve({}), searchParams: Promise.resolve(searchParams) }) as PageProps<'/audit'>;

const formProps = (): Parameters<typeof AuditForm>[0] => {
  const props = vi.mocked(AuditForm).mock.calls[0]?.[0];

  if (props === undefined) {
    throw new Error('AuditForm was not rendered');
  }

  return props;
};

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
    expect((await generateMetadata()).title).toBe('Request a website audit');
  });
});
