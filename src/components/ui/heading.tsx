import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

/**
 * The Blueprint type scale in Manrope: the phone size first, the desktop size
 * from `md` up. `display` is the page h1; `xl` a section title; `lg` the
 * title of a band; `md` a compact section title; `feature` the name of a
 * featured item; `sm` a title in a list.
 */
export const headingVariants = cva('font-display text-ink text-balance', {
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

interface HeadingProps extends HTMLAttributes<HTMLHeadingElement>, VariantProps<typeof headingVariants> {
  level?: 1 | 2 | 3 | 4;
}

/** The outline level (`level`) and the visual size (`size`) are set apart. */
export function Heading({ level = 2, size, className, ...rest }: HeadingProps) {
  const Tag = `h${level}` as const;

  return <Tag className={cn(headingVariants({ size }), className)} {...rest} />;
}
