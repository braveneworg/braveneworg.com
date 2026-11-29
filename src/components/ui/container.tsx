/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

interface ContainerProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'header' | 'footer' | 'nav';
}

/**
 * The site's content width: 1200px inside 40px gutters from `md` up (1280px
 * in all, the design's desktop board), 20px gutters on a phone.
 */
export function Container({ as: Tag = 'div', className, ...rest }: ContainerProps) {
  return <Tag className={cn('mx-auto w-full max-w-7xl px-5 md:px-10', className)} {...rest} />;
}
