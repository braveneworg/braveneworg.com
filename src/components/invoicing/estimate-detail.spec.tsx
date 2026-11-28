/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import type { EstimateView } from '@/lib/invoice-view';

import { EstimateDetail } from './estimate-detail';

vi.mock('./print-button', () => ({ PrintButton: () => <button type="button">Print or save as PDF</button> }));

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

const standingWords = (): string | null | undefined =>
  screen.getByRole('heading', { level: 1 }).closest('header')?.querySelector(':scope > p')?.textContent;

describe('EstimateDetail', () => {
  it('draws the estimate: its number, who it is for and when it was sent', () => {
    render(<EstimateDetail estimate={ESTIMATE} />);

    expect({
      heading: screen.getByRole('heading', { level: 1 }).textContent,
      standing: standingWords(),
      client: screen.getByRole('region', { name: 'Prepared for' }).textContent,
      dates: [...document.querySelectorAll('time')].map((time) => time.textContent),
    }).toEqual({
      heading: 'Estimate EST-1003',
      standing: 'Sent November 20, 2026',
      client: 'Prepared forCasey Client',
      dates: ['November 20, 2026'],
    });
  });

  // Each line and the total are marked as an estimate.
  it('calls the total an estimate', () => {
    render(<EstimateDetail estimate={ESTIMATE} />);

    expect(screen.getByRole('table').querySelector('tfoot')?.textContent).toBe('Estimated total$2,400.00');
  });

  // Never payable: nothing is owed on it, and the client says yes to the owner, not to the site.
  it('says it is not a bill, and how to go ahead', () => {
    render(<EstimateDetail estimate={ESTIMATE} />);

    expect(screen.getByRole('status').textContent).toBe(
      'This is an estimate, not a bill: nothing is owed on it. To go ahead, call Pat Owner at (919) 555-0100 or write to web@example.com.'
    );
  });

  it('has nothing to pay with and no date due', () => {
    render(<EstimateDetail estimate={ESTIMATE} />);

    expect({
      pay: screen.queryByRole('button', { name: /^Pay/ }),
      due: screen.queryByText(/due/i),
    }).toEqual({ pay: null, due: null });
  });

  it('offers to print the estimate', () => {
    render(<EstimateDetail estimate={ESTIMATE} />);

    expect(screen.getByRole('button', { name: 'Print or save as PDF' }).tagName).toBe('BUTTON');
  });

  it('says a cancelled estimate is cancelled', () => {
    render(<EstimateDetail estimate={{ ...ESTIMATE, status: 'cancelled' }} />);

    expect({ standing: standingWords(), note: screen.getByRole('status').textContent }).toEqual({
      standing: 'Cancelled',
      note: 'This estimate was cancelled. Questions? Call Pat Owner at (919) 555-0100.',
    });
  });

  it('says a draft is a preview only the owner can see', () => {
    render(<EstimateDetail estimate={{ ...ESTIMATE, status: 'draft' }} />);

    expect({ standing: standingWords(), note: screen.getByRole('status').textContent }).toEqual({
      standing: 'Draft preview',
      note: 'This is a preview. EST-1003 has not been sent, and only you, signed in to the admin, can open this page. Casey Client will see it as it is drawn here.',
    });
  });
});
