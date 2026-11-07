import { useRouter } from 'next/navigation';

import { RefreshRouteOnSave as PayloadRefreshRouteOnSave } from '@payloadcms/live-preview-react';
import { render } from '@testing-library/react';

import { RefreshRouteOnSave } from './refresh-route-on-save';

vi.mock('@payloadcms/live-preview-react', () => ({ RefreshRouteOnSave: vi.fn(() => null) }));

type PayloadProps = Parameters<typeof PayloadRefreshRouteOnSave>[0];

const propsPassed = (): PayloadProps => {
  const props = vi.mocked(PayloadRefreshRouteOnSave).mock.calls[0]?.[0];

  if (props === undefined) {
    throw new Error('RefreshRouteOnSave from Payload was not rendered');
  }

  return props;
};

describe('RefreshRouteOnSave', () => {
  it('listens for saves from the admin at the server URL', () => {
    render(<RefreshRouteOnSave serverURL="http://localhost:5120" />);

    expect(propsPassed().serverURL).toBe('http://localhost:5120');
  });

  it('re-renders the route from the server on every save', () => {
    const refresh = vi.fn();
    vi.mocked(useRouter).mockReturnValueOnce({ refresh } as unknown as ReturnType<typeof useRouter>);
    render(<RefreshRouteOnSave serverURL="http://localhost:5120" />);

    propsPassed().refresh();

    expect(refresh).toHaveBeenCalledOnce();
  });
});
