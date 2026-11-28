/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render } from '@testing-library/react';

import { TURNSTILE_SCRIPT_SRC, TURNSTILE_TOKEN_FIELD } from '@/lib/turnstile';

import { Turnstile } from './turnstile';

interface ScriptProps {
  src: string;
  nonce?: string;
  onReady?: () => void;
}

const scriptProps: ScriptProps[] = [];

vi.mock('next/script', () => ({
  default: (props: ScriptProps) => {
    scriptProps.push(props);
    return null;
  },
}));

describe('Turnstile', () => {
  beforeEach(() => {
    scriptProps.length = 0;
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'turnstile');
  });

  it('loads the Turnstile script for explicit rendering, with the CSP nonce', () => {
    render(<Turnstile siteKey="1x00000000000000000000AA" nonce="abc123" />);

    expect(scriptProps[0]).toMatchObject({
      src: TURNSTILE_SCRIPT_SRC,
      nonce: 'abc123',
    });
  });

  it('renders the managed widget into its slot once the script is ready', () => {
    const renderWidget = vi.fn(() => 'widget-1');
    Reflect.set(globalThis, 'turnstile', { render: renderWidget, remove: vi.fn() });
    const { container } = render(<Turnstile siteKey="1x00000000000000000000AA" />);

    scriptProps[0]?.onReady?.();

    expect(renderWidget).toHaveBeenCalledWith(container.firstElementChild, {
      sitekey: '1x00000000000000000000AA',
      'response-field-name': TURNSTILE_TOKEN_FIELD,
    });
  });

  it('removes the widget when the form goes away', () => {
    const remove = vi.fn();
    Reflect.set(globalThis, 'turnstile', { render: vi.fn(() => 'widget-1'), remove });
    const { unmount } = render(<Turnstile siteKey="1x00000000000000000000AA" />);
    scriptProps[0]?.onReady?.();

    unmount();

    expect(remove).toHaveBeenCalledWith('widget-1');
  });

  it('submits the enclosing form the moment the widget passes, when asked to', () => {
    let options: { callback?: () => void } | undefined;
    Reflect.set(globalThis, 'turnstile', {
      render: vi.fn((_slot: HTMLElement, given: { callback?: () => void }) => {
        options = given;
        return 'widget-1';
      }),
      remove: vi.fn(),
    });
    const { container } = render(
      <form>
        <Turnstile siteKey="1x00000000000000000000AA" submitOnSuccess />
      </form>
    );
    const form = container.querySelector('form');
    const requestSubmit = form ? vi.spyOn(form, 'requestSubmit').mockImplementation(() => undefined) : undefined;

    scriptProps[0]?.onReady?.();
    options?.callback?.();

    expect(requestSubmit).toHaveBeenCalledOnce();
  });

  it('passes no callback unless asked to submit', () => {
    const renderWidget = vi.fn((_slot: HTMLElement, _options: object) => 'widget-1');
    Reflect.set(globalThis, 'turnstile', { render: renderWidget, remove: vi.fn() });
    render(
      <form>
        <Turnstile siteKey="1x00000000000000000000AA" />
      </form>
    );

    scriptProps[0]?.onReady?.();

    expect(renderWidget.mock.calls[0]?.[1]).not.toHaveProperty('callback');
  });

  // Cloudflare redeems a token once: the one an answered submission carried is spent.
  it('fetches a fresh token when the answer it is handed changes', () => {
    const reset = vi.fn();
    Reflect.set(globalThis, 'turnstile', { render: vi.fn(() => 'widget-1'), remove: vi.fn(), reset });
    const { rerender } = render(<Turnstile siteKey="1x00000000000000000000AA" resetOn={{ success: false }} />);
    scriptProps[0]?.onReady?.();

    rerender(<Turnstile siteKey="1x00000000000000000000AA" resetOn={{ success: false, error: 'Not sent.' }} />);

    expect(reset).toHaveBeenCalledExactlyOnceWith('widget-1');
  });

  it('keeps its token while the answer stays the same', () => {
    const idle = { success: false };
    const reset = vi.fn();
    Reflect.set(globalThis, 'turnstile', { render: vi.fn(() => 'widget-1'), remove: vi.fn(), reset });
    const { rerender } = render(<Turnstile siteKey="1x00000000000000000000AA" resetOn={idle} />);
    scriptProps[0]?.onReady?.();

    rerender(<Turnstile siteKey="1x00000000000000000000AA" resetOn={idle} />);

    expect(reset).not.toHaveBeenCalled();
  });

  it('has no token to replace before the widget is drawn', () => {
    const reset = vi.fn();
    Reflect.set(globalThis, 'turnstile', { render: vi.fn(() => 'widget-1'), remove: vi.fn(), reset });
    const { rerender } = render(<Turnstile siteKey="1x00000000000000000000AA" resetOn={{ success: false }} />);

    rerender(<Turnstile siteKey="1x00000000000000000000AA" resetOn={{ success: false, error: 'Not sent.' }} />);

    expect(reset).not.toHaveBeenCalled();
  });

  it('does nothing if the script has not defined its API', () => {
    const { container } = render(<Turnstile siteKey="1x00000000000000000000AA" />);

    scriptProps[0]?.onReady?.();

    expect(container.firstElementChild).toBeEmptyDOMElement();
  });
});
