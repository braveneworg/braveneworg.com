/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { InputHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

export const controlClasses =
  'border-line text-ink placeholder:text-muted focus-visible:border-accent focus-visible:outline-accent aria-invalid:border-red-700 w-full rounded-md border bg-white px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-1';

export function Input({ className, type = 'text', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type={type} className={cn(controlClasses, 'min-h-11', className)} {...rest} />;
}
