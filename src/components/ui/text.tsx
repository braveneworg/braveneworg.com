/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

/**
 * Body copy in IBM Plex Sans: the phone size first, the desktop size from
 * `md` up. Line height follows the design's root: 1.5 on a phone, 1.55 on a
 * desktop.
 */
export const textVariants = cva('font-text', {
  variants: {
    size: {
      lead: 'text-17 leading-normal md:text-xl md:leading-[1.55]',
      intro: 'text-15 leading-normal md:text-lg md:leading-[1.55]',
      body: 'text-base leading-normal md:text-17 md:leading-[1.55]',
      small: 'text-sm leading-normal md:text-base md:leading-[1.55]',
      caption: 'text-13 leading-normal md:text-15 md:leading-[1.55]',
    },
    tone: {
      default: 'text-ink',
      muted: 'text-muted',
    },
  },
  defaultVariants: { size: 'body', tone: 'default' },
});

interface TextProps extends HTMLAttributes<HTMLElement>, VariantProps<typeof textVariants> {
  as?: 'p' | 'span' | 'div';
}

export function Text({ as: Tag = 'p', size, tone, className, ...rest }: TextProps) {
  return <Tag className={cn(textVariants({ size, tone }), className)} {...rest} />;
}
