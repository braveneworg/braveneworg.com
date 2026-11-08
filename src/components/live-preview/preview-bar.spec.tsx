import { render, screen } from '@testing-library/react';

import { PreviewBar } from './preview-bar';

describe('PreviewBar', () => {
  it('says the page shows a draft', () => {
    render(<PreviewBar />);

    expect(screen.getByRole('complementary', { name: 'Draft preview' })).toHaveTextContent('Previewing a draft');
  });

  it('leaves preview through the exit route', () => {
    render(<PreviewBar />);

    expect(screen.getByRole('button', { name: 'Exit preview' }).closest('form')).toHaveAttribute(
      'action',
      '/api/exit-preview'
    );
  });
});
