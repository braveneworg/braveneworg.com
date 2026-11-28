/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

import { ConsentBanner } from './consent-banner';

const banner = (): HTMLElement => screen.getByRole('region', { name: 'Analytics cookies' });

describe('ConsentBanner', () => {
  // A printed page is the document alone: an invoice or an estimate a client keeps.
  it('is left off a printed page', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(banner()).toHaveClass('print:hidden');
  });

  // Its buttons do nothing without scripts, and nothing loads without a yes.
  it('is left off a page whose scripts do not run', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(banner()).toHaveClass('noscript:hidden');
  });

  // The server sends the question to everyone, and a script hides it before
  // the first paint from a visitor who answered. React then meets a `hidden`
  // it did not render.
  it('hydrates without complaint over a question the page already hid', async () => {
    const complaints = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    const question = <ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />;

    container.innerHTML = renderToString(question);
    container.querySelector('section')?.setAttribute('hidden', '');
    const root = await act(async () => hydrateRoot(container, question));

    expect({ complaints: complaints.mock.calls, hidden: container.querySelector('section')?.hidden }).toEqual({
      complaints: [],
      hidden: true,
    });

    act(() => root.unmount());
    container.remove();
    complaints.mockRestore();
  });

  it('asks in a labelled region, so it is found among the landmarks', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(banner()).toBeInTheDocument();
  });

  it('says what is asked and that nothing is set without a yes', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(banner()).toHaveTextContent(/Google Analytics.*sets cookies only if you allow it/);
  });

  it('links the privacy policy', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(within(banner()).getByRole('link', { name: 'Privacy policy' })).toHaveAttribute('href', '/privacy');
  });

  it('answers yes with Allow', () => {
    const onChoose = vi.fn();
    render(<ConsentBanner onChoose={onChoose} onDismiss={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Allow' }));

    expect(onChoose).toHaveBeenCalledWith('granted');
  });

  it('answers no with No thanks', () => {
    const onChoose = vi.fn();
    render(<ConsentBanner onChoose={onChoose} onDismiss={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'No thanks' }));

    expect(onChoose).toHaveBeenCalledWith('denied');
  });

  // Refusing must be no harder than allowing: the same control, the same size, side by side.
  it('gives both answers a button of the same size', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(screen.getAllByRole('button').map((button) => button.classList.contains('min-h-11'))).toEqual([true, true]);
  });

  // The layout pads its scroll area while an element with this attribute is on
  // the page, so a focused link is never left under the banner (WCAG 2.2, 2.4.11).
  it('marks itself for the layout', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(banner()).toHaveAttribute('data-consent-banner');
  });

  // Below lg the Call / Get-audit bar is fixed to the foot of the screen and
  // has to stay usable: the banner sits on top of it. From lg up it is a card
  // in the corner.
  it('sits above the action bar below lg and in the corner from lg up', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(banner()).toHaveClass('fixed', 'bottom-20', 'lg:bottom-4', 'lg:left-4', 'lg:max-w-sm');
  });

  it('leaves the focus where it is on a first visit', () => {
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={vi.fn()} />);

    expect(banner()).not.toHaveFocus();
  });

  describe('opened again from Cookie settings', () => {
    /** The footer's button with the focus on it, then the banner it opened. */
    const renderFromOpener = (onChoose = vi.fn(), onDismiss = vi.fn()): HTMLElement => {
      render(<button type="button">Cookie settings</button>);
      const opener = screen.getByRole('button', { name: 'Cookie settings' });
      opener.focus();
      render(<ConsentBanner reopened onChoose={onChoose} onDismiss={onDismiss} />);

      return opener;
    };

    it('takes the focus, so a keyboard or screen reader user lands on the question', () => {
      renderFromOpener();

      expect(banner()).toHaveFocus();
    });

    it('is put away by Escape without an answer', () => {
      const onChoose = vi.fn();
      const onDismiss = vi.fn();
      renderFromOpener(onChoose, onDismiss);

      fireEvent.keyDown(banner(), { key: 'Escape' });

      expect([onDismiss.mock.calls.length, onChoose.mock.calls.length]).toEqual([1, 0]);
    });

    it('hands the focus back to where it came from once answered', () => {
      const opener = renderFromOpener();

      fireEvent.click(screen.getByRole('button', { name: 'Allow' }));

      expect(opener).toHaveFocus();
    });

    it('hands the focus back when put away by Escape', () => {
      const opener = renderFromOpener();

      fireEvent.keyDown(banner(), { key: 'Escape' });

      expect(opener).toHaveFocus();
    });
  });

  // On a first visit there is nothing to go back to: the question stays until it is answered.
  it('ignores Escape on a first visit', () => {
    const onDismiss = vi.fn();
    render(<ConsentBanner onChoose={vi.fn()} onDismiss={onDismiss} />);

    fireEvent.keyDown(banner(), { key: 'Escape' });

    expect(onDismiss).not.toHaveBeenCalled();
  });
});
