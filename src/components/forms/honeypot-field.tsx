import type { UseFormRegisterReturn } from 'react-hook-form';

import { HONEYPOT_FIELD } from '@/lib/validation/form-fields';

/**
 * The honeypot input: off-screen, out of the tab order and hidden from
 * assistive technology, so only a bot ever fills it. Spread `register(HONEYPOT_FIELD)` in.
 */
export const HoneypotField = (registration: UseFormRegisterReturn<typeof HONEYPOT_FIELD>) => (
  <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
    <label htmlFor={HONEYPOT_FIELD}>Leave this empty</label>
    <input id={HONEYPOT_FIELD} {...registration} tabIndex={-1} autoComplete="off" />
  </div>
);
