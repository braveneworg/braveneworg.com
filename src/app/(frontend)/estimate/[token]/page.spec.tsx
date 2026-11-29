/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import { render, screen } from '@testing-library/react';

import { EstimateDetail } from '@/components/invoicing/estimate-detail';
import { isAdminSession } from '@/lib/admin-session';
import type { EstimateView } from '@/lib/invoice-view';
import { DocumentPageService } from '@/lib/services/DocumentPageService';

import EstimatePage, { generateMetadata } from './page';

vi.mock('next/server', () => ({ connection: vi.fn(async () => undefined) }));
vi.mock('@/lib/admin-session', () => ({ isAdminSession: vi.fn() }));
vi.mock('@/lib/services/DocumentPageService', () => ({ DocumentPageService: { estimate: vi.fn() } }));
vi.mock('@/components/invoicing/estimate-detail', () => ({
  EstimateDetail: vi.fn(() => <div data-testid="estimate" />),
}));

const TOKEN = 'b'.repeat(64);
const ESTIMATE: EstimateView = {
  number: 'EST-1003',
  status: 'sent',
  from: {
    businessName: 'Brave New Org, LLC',
    ownerName: 'Pat Owner',
    phone: '(919) 555-0100',
    email: 'web@example.com',
  },
  clientName: 'Casey Client',
  lineItems: [{ key: 'line-1', description: 'Launch Site', amount: 2400 }],
  total: 2400,
  dateSent: '2026-11-20T18:00:00.000Z',
};

const propsFor = (token: string): PageProps<'/estimate/[token]'> =>
  ({ params: Promise.resolve({ token }), searchParams: Promise.resolve({}) }) as PageProps<'/estimate/[token]'>;

describe('Estimate page', () => {
  beforeEach(() => {
    vi.mocked(notFound).mockImplementation(() => {
      throw new Error('NEXT_NOT_FOUND');
    });
    vi.mocked(isAdminSession).mockResolvedValue(false);
    vi.mocked(DocumentPageService.estimate).mockResolvedValue(ESTIMATE);
  });

  it('draws the estimate behind the token', async () => {
    render(await EstimatePage(propsFor(TOKEN)));

    expect({
      drawn: screen.getByTestId('estimate').tagName,
      asked: vi.mocked(DocumentPageService.estimate).mock.calls[0],
      estimate: vi.mocked(EstimateDetail).mock.calls[0]?.[0].estimate,
    }).toEqual({ drawn: 'DIV', asked: [TOKEN, { preview: false }], estimate: ESTIMATE });
  });

  it('asks for a preview when the request is signed in to the admin', async () => {
    vi.mocked(isAdminSession).mockResolvedValue(true);

    render(await EstimatePage(propsFor(TOKEN)));

    expect(vi.mocked(DocumentPageService.estimate).mock.calls[0]).toEqual([TOKEN, { preview: true }]);
  });

  it('answers 404 for a token no estimate a visitor may read carries', async () => {
    vi.mocked(DocumentPageService.estimate).mockResolvedValue(null);

    await expect(EstimatePage(propsFor(TOKEN))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('answers 404 for the estimate number, which is not a token, without touching the database', async () => {
    await expect(EstimatePage(propsFor('EST-1003'))).rejects.toThrow('NEXT_NOT_FOUND');
    expect(vi.mocked(DocumentPageService.estimate).mock.calls.length).toBe(0);
  });

  it('renders only at request time', async () => {
    render(await EstimatePage(propsFor(TOKEN)));

    expect(connection).toHaveBeenCalled();
  });

  it('titles the page by the estimate number and keeps it out of search', async () => {
    expect(await generateMetadata(propsFor(TOKEN))).toEqual({
      title: 'Estimate EST-1003',
      robots: { index: false, follow: false },
    });
  });

  it('gives a wrong link a plain title and no number', async () => {
    vi.mocked(DocumentPageService.estimate).mockResolvedValue(null);

    expect((await generateMetadata(propsFor(TOKEN))).title).toBe('Estimate');
  });
});
