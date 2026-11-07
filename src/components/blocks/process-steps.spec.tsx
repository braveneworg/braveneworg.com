import { render, screen, within } from '@testing-library/react';

import { ProcessSteps } from './process-steps';
import { processStepsExample } from './process-steps.example';

describe('ProcessSteps', () => {
  it('lists the steps in order', () => {
    render(<ProcessSteps {...processStepsExample} />);

    expect(
      within(screen.getByRole('list'))
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent)
    ).toEqual(['Audit', '20-minute call', 'One-page proposal', 'Deposit']);
  });

  it('describes each step', () => {
    render(<ProcessSteps {...processStepsExample} />);

    expect(screen.getByText('About your business, not the site.')).toBeInTheDocument();
  });

  it('leaves out a description that is not set', () => {
    render(<ProcessSteps blockType="processSteps" heading="How it works" steps={[{ title: 'Audit' }]} />);

    expect(screen.getByRole('listitem')).toHaveTextContent(/^1Audit$/);
  });
});
