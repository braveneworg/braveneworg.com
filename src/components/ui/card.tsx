/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'article' | 'div' | 'li';
}

/** A bordered white card: 8px corners on a phone, 10px from `md` up, as in the design. */
export function Card({ as: Tag = 'article', className, ...rest }: CardProps) {
  return (
    <Tag
      className={cn(
        'border-line flex flex-col gap-4 rounded-lg border bg-white p-5 md:rounded-[10px] md:p-6',
        className
      )}
      {...rest}
    />
  );
}
