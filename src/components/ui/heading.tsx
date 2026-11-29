/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

/**
 * The Blueprint type scale in Manrope: the phone size first, the desktop size
 * from `md` up. `display` is the page h1; `xl` a section title; `lg` the
 * title of a band; `md` a compact section title; `feature` the name of a
 * featured item; `sm` a title in a list.
 */
export const headingVariants = cva('font-display text-ink', {
  variants: {
    size: {
      display:
        'text-38 leading-[1.08] font-extrabold tracking-[-0.02em] md:text-56 md:leading-[1.05] md:tracking-[-0.025em]',
      xl: 'text-28 leading-[1.1] font-extrabold tracking-[-0.02em] md:text-40 md:leading-[1.05]',
      lg: 'text-26 leading-[1.1] font-extrabold tracking-[-0.02em] md:text-4xl md:leading-[1.05]',
      md: 'text-2xl leading-tight font-extrabold tracking-[-0.02em] md:text-3xl md:leading-tight',
      feature: 'text-xl leading-[1.15] font-bold md:text-32 md:leading-[1.1]',
      sm: 'text-19 leading-snug font-bold md:text-2xl md:leading-snug',
    },
  },
  defaultVariants: { size: 'xl' },
});

/** The id every h1 carries, and the fragment the skip link jumps to: the first h1 on the page. */
export const MAIN_HEADING_ID = 'main';

interface HeadingProps extends HTMLAttributes<HTMLHeadingElement>, VariantProps<typeof headingVariants> {
  level?: 1 | 2 | 3 | 4;
}

/**
 * The outline level (`level`) and the visual size (`size`) are set apart. An
 * h1 always takes `MAIN_HEADING_ID`, whatever `id` it is handed, so the skip
 * link has a target on every page; the other levels keep the id they are given.
 */
export function Heading({ level = 2, size, className, id, ...rest }: HeadingProps) {
  const Tag = `h${level}` as const;

  return <Tag id={level === 1 ? MAIN_HEADING_ID : id} className={cn(headingVariants({ size }), className)} {...rest} />;
}
