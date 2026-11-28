/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

/** A short label on the tint, with the same 6px corners as every chip in the design. */
export function Badge({ className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn('bg-tint text-ink text-15 inline-flex items-center rounded-md px-3 py-1 font-medium', className)}
      {...rest}
    />
  );
}
