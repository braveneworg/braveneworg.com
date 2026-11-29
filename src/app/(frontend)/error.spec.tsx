/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ErrorPage from './error';

const { report } = vi.hoisted(() => ({ report: vi.fn(async () => undefined) }));

vi.mock('@/lib/browser-sentry', () => ({ browserSentry: { report } }));

describe('Error page', () => {
  it('says something went wrong without showing the error', () => {
    render(<ErrorPage error={new Error('database password is hunter2')} retry={vi.fn()} />);

    expect([
      screen.getByRole('heading', { level: 1 }).textContent,
      document.body.textContent?.includes('hunter2'),
    ]).toEqual(['Something went wrong', false]);
  });

  it('lets the visitor try again', async () => {
    const retry = vi.fn();
    render(<ErrorPage error={new Error('boom')} retry={retry} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledOnce();
  });

  it('keeps the audit within reach', () => {
    render(<ErrorPage error={new Error('boom')} retry={vi.fn()} />);

    expect(screen.getByRole('link', { name: 'Request a website audit' })).toHaveAttribute('href', '/audit');
  });

  it('reports the error to Sentry', () => {
    const error = new Error('boom');
    render(<ErrorPage error={error} retry={vi.fn()} />);

    expect(report).toHaveBeenCalledWith(error);
  });
});
