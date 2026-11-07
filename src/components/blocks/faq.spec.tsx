import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Faq } from './faq';
import { faqExample } from './faq.example';

describe('Faq', () => {
  it('shows every question', () => {
    render(<Faq {...faqExample} />);

    expect(screen.getAllByText(/\?$/).map((node) => node.textContent)).toEqual([
      'How long does it take?',
      'What do I provide?',
      'Who owns it?',
      'What if I already have a site?',
    ]);
  });

  it('reveals an answer when its question is activated, with no script', async () => {
    const user = userEvent.setup();
    render(<Faq {...faqExample} />);

    await user.click(screen.getByText('Who owns it?'));

    expect(screen.getByText('Who owns it?').closest('details')).toHaveAttribute('open');
  });
});
