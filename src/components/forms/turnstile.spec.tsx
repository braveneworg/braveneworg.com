import { render } from '@testing-library/react';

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
      src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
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
      'response-field-name': 'turnstileToken',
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

  it('does nothing if the script has not defined its API', () => {
    const { container } = render(<Turnstile siteKey="1x00000000000000000000AA" />);

    scriptProps[0]?.onReady?.();

    expect(container.firstElementChild).toBeEmptyDOMElement();
  });
});
