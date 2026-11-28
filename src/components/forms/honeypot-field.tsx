/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { UseFormRegisterReturn } from 'react-hook-form';

import { HONEYPOT_FIELD } from '@/lib/validation/form-fields';

/**
 * The honeypot input: off-screen, out of the tab order and hidden from
 * assistive technology, so only a bot ever fills it. `LeadForm` renders it,
 * registered under `HONEYPOT_FIELD`.
 */
export const HoneypotField = (registration: UseFormRegisterReturn) => (
  <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
    <label htmlFor={HONEYPOT_FIELD}>Leave this empty</label>
    <input id={HONEYPOT_FIELD} {...registration} tabIndex={-1} autoComplete="off" />
  </div>
);
