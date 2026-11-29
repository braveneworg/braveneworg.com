/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Dialog } from './dialog';

describe('Dialog', () => {
  it('opens as a modal with its title as the accessible name', () => {
    render(
      <Dialog open onClose={vi.fn()} title="Pay for your website audit">
        <p>Body</p>
      </Dialog>
    );

    const dialog = screen.getByRole('dialog', { name: 'Pay for your website audit' });

    expect({ open: dialog.hasAttribute('open'), modal: dialog.getAttribute('aria-modal') }).toEqual({
      open: true,
      modal: 'true',
    });
  });

  it('renders nothing of the body while closed, so the body only mounts on open', () => {
    render(
      <Dialog open={false} onClose={vi.fn()} title="Closed">
        <p>Body</p>
      </Dialog>
    );

    expect(screen.queryByText('Body')).toBeNull();
  });

  it('closes from its button and tells the owner', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Dialog open onClose={onClose} title="Pay">
        <p>Body</p>
      </Dialog>
    );

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes when the owner sets open to false', () => {
    const { rerender } = render(
      <Dialog open onClose={vi.fn()} title="Pay">
        <p>Body</p>
      </Dialog>
    );

    rerender(
      <Dialog open={false} onClose={vi.fn()} title="Pay">
        <p>Body</p>
      </Dialog>
    );

    expect(screen.getByRole('dialog', { hidden: true }).hasAttribute('open')).toBe(false);
  });
});
