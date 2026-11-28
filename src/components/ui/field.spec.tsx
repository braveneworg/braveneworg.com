/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render, screen } from '@testing-library/react';

import { Field } from './field';
import { Input } from './input';

describe('Field', () => {
  it('labels its control', () => {
    render(<Field label="Business name">{(control) => <Input {...control} />}</Field>);

    expect(screen.getByRole('textbox', { name: 'Business name' })).toBeInTheDocument();
  });

  it('links the hint to the control', () => {
    render(
      <Field label="Website" hint="Start with https://">
        {(control) => <Input {...control} />}
      </Field>
    );

    expect(screen.getByRole('textbox', { name: 'Website' })).toHaveAccessibleDescription('Start with https://');
  });

  it('links the error to the control', () => {
    render(
      <Field label="Email" error="Enter an email address.">
        {(control) => <Input {...control} />}
      </Field>
    );

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('Enter an email address.');
  });

  it('marks the control invalid while it has an error', () => {
    render(
      <Field label="Email" error="Enter an email address.">
        {(control) => <Input {...control} />}
      </Field>
    );

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('describes the control by both hint and error, hint first', () => {
    render(
      <Field label="Website" hint="Start with https://" error="Enter a web address.">
        {(control) => <Input {...control} />}
      </Field>
    );

    expect(screen.getByRole('textbox', { name: 'Website' })).toHaveAccessibleDescription(
      'Start with https:// Enter a web address.'
    );
  });

  it('marks an optional field in its label', () => {
    render(
      <Field label="Phone" optional>
        {(control) => <Input {...control} />}
      </Field>
    );

    expect(screen.getByRole('textbox', { name: 'Phone (optional)' })).toBeInTheDocument();
  });

  it('has no description when there is no hint or error', () => {
    render(<Field label="Name">{(control) => <Input {...control} />}</Field>);

    expect(screen.getByRole('textbox', { name: 'Name' })).not.toHaveAttribute('aria-describedby');
  });

  it('announces the error politely', () => {
    render(
      <Field label="Email" error="Enter an email address.">
        {(control) => <Input {...control} />}
      </Field>
    );

    expect(screen.getByText('Enter an email address.')).toHaveAttribute('aria-live', 'polite');
  });
});
