/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { render } from '@testing-library/react';
import type { UseFormRegisterReturn } from 'react-hook-form';

import { HONEYPOT_FIELD } from '@/lib/validation/form-fields';

import { HoneypotField } from './honeypot-field';

const registration = {
  name: HONEYPOT_FIELD,
  onChange: vi.fn(),
  onBlur: vi.fn(),
  ref: vi.fn(),
} as unknown as UseFormRegisterReturn<typeof HONEYPOT_FIELD>;

describe('HoneypotField', () => {
  it('is a labelled input under the shared honeypot name', () => {
    const { container } = render(<HoneypotField {...registration} />);
    const input = container.querySelector('input');

    expect([input?.name, input?.id, container.querySelector('label')?.htmlFor]).toEqual([
      HONEYPOT_FIELD,
      HONEYPOT_FIELD,
      HONEYPOT_FIELD,
    ]);
  });

  it('is hidden from assistive technology, the tab order and autofill', () => {
    const { container } = render(<HoneypotField {...registration} />);

    expect([
      container.firstElementChild?.getAttribute('aria-hidden'),
      container.querySelector('input')?.tabIndex,
      container.querySelector('input')?.autocomplete,
    ]).toEqual(['true', -1, 'off']);
  });
});
