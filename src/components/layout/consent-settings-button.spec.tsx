import { act, fireEvent, render, screen } from '@testing-library/react';

import { closeConsentSettings, consentSettingsOpen } from '@/lib/analytics-consent';

import { ConsentSettingsButton } from './consent-settings-button';

describe('ConsentSettingsButton', () => {
  beforeEach(() => {
    act(() => closeConsentSettings());
  });

  it('is a button, since it opens something on this page and goes nowhere', () => {
    render(<ConsentSettingsButton />);

    expect(screen.getByRole('button', { name: 'Cookie settings' })).toHaveAttribute('type', 'button');
  });

  it('opens the analytics question again', () => {
    render(<ConsentSettingsButton />);

    fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }));

    expect(consentSettingsOpen()).toBe(true);
  });

  it('takes the look it is given, to sit among the footer links', () => {
    render(<ConsentSettingsButton className="underline" />);

    expect(screen.getByRole('button', { name: 'Cookie settings' })).toHaveClass('underline');
  });
});
