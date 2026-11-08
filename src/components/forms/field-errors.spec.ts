import type { FieldErrors } from 'react-hook-form';

import { mergeFieldErrors } from './field-errors';

describe('mergeFieldErrors', () => {
  it('starts from what the server returned, the only source with JavaScript off', () => {
    expect([...mergeFieldErrors({}, { email: 'Enter an email address.' })]).toEqual([
      ['email', 'Enter an email address.'],
    ]);
  });

  it('lets the browser-side check win for a field both report', () => {
    const client = { email: { type: 'invalid', message: 'Browser says no.' } } as FieldErrors<{ email: string }>;

    expect(mergeFieldErrors(client, { email: 'Server says no.' }).get('email')).toBe('Browser says no.');
  });

  it('ignores a client error without a message', () => {
    const client = { email: { type: 'invalid' } } as FieldErrors<{ email: string }>;

    expect(mergeFieldErrors(client).size).toBe(0);
  });
});
