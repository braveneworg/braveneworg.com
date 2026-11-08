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

    expect(screen.getByRole('listitem')).toHaveTextContent(/^Step 1Audit$/);
  });

  // The chosen board's strip: each step on a rule, "Step N" beside its icon, the first rule in the accent.
  it('labels each step by number beside its icon', () => {
    render(<ProcessSteps {...processStepsExample} />);

    expect(
      screen
        .getAllByRole('listitem')
        .map((item) => [item.firstElementChild?.textContent, item.querySelector('svg') !== null])
    ).toEqual([
      ['Step 1', true],
      ['Step 2', true],
      ['Step 3', true],
      ['Step 4', true],
    ]);
  });

  it('rules the first step in the accent and the rest in the hairline', () => {
    render(<ProcessSteps {...processStepsExample} />);

    expect(screen.getAllByRole('listitem').map((item) => item.className.includes('border-t-accent'))).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });
});
