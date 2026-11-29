/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { PrintButton } from './print-button';

describe('PrintButton', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Decision: no PDF. The page prints cleanly, and the browser's print dialog saves one.
  it('opens the browser’s print dialog', async () => {
    // The test browser has no print dialog of its own.
    const print = vi.fn();
    vi.stubGlobal('print', print);

    render(<PrintButton />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Print or save as PDF' }));

    expect(print).toHaveBeenCalledOnce();
  });

  it('is left off the printed page', () => {
    render(<PrintButton />);

    expect(screen.getByRole('button', { name: 'Print or save as PDF' }).classList.contains('print:hidden')).toBe(true);
  });
});
