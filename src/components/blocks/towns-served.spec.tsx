import { render, screen } from '@testing-library/react';

import { TownsServed } from './towns-served';
import { townsServedExample } from './towns-served.example';

describe('TownsServed', () => {
  it('links every town page', () => {
    render(<TownsServed {...townsServedExample} />);

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/web-design/wake-forest',
      '/web-design/raleigh',
      '/web-design/durham',
      '/web-design/cary',
      '/web-design/apex',
      '/web-design/chapel-hill',
    ]);
  });

  it('labels the section by its heading', () => {
    render(<TownsServed {...townsServedExample} />);

    expect(screen.getByRole('region', { name: 'Towns we serve' })).toBeInTheDocument();
  });
});
