/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import GlobalError from './global-error';

const { report } = vi.hoisted(() => ({ report: vi.fn(async () => undefined) }));

vi.mock('@/lib/browser-sentry', () => ({ browserSentry: { report } }));
vi.mock('./globals.css', () => ({}));

describe('Global error', () => {
  it('says something went wrong without showing the error', () => {
    render(<GlobalError error={new Error('database password is hunter2')} retry={vi.fn()} />, {
      container: document,
    });

    expect([
      screen.getByRole('heading', { level: 1 }).textContent,
      document.body.textContent?.includes('hunter2'),
    ]).toEqual(['Something went wrong', false]);
  });

  it('lets the visitor try again', async () => {
    const retry = vi.fn();
    render(<GlobalError error={new Error('boom')} retry={retry} />, { container: document });

    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }));

    expect(retry).toHaveBeenCalledOnce();
  });

  it('reports the error to Sentry', () => {
    const error = new Error('boom');
    render(<GlobalError error={error} retry={vi.fn()} />, { container: document });

    expect(report).toHaveBeenCalledWith(error);
  });
});
