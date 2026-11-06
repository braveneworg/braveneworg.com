import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

export const headingVariants = cva('font-display text-ink tracking-tight text-balance', {
  variants: {
    size: {
      display: 'text-4xl leading-tight font-extrabold sm:text-5xl lg:text-6xl',
      xl: 'text-3xl leading-tight font-extrabold sm:text-4xl',
      lg: 'text-2xl leading-snug font-bold sm:text-3xl',
      md: 'text-xl leading-snug font-bold',
      sm: 'text-lg leading-snug font-semibold',
    },
  },
  defaultVariants: { size: 'lg' },
});

interface HeadingProps extends HTMLAttributes<HTMLHeadingElement>, VariantProps<typeof headingVariants> {
  level?: 1 | 2 | 3 | 4;
}

/** The outline level (`level`) and the visual size (`size`) are set apart. */
export function Heading({ level = 2, size, className, ...rest }: HeadingProps) {
  const Tag = `h${level}` as const;

  return <Tag className={cn(headingVariants({ size }), className)} {...rest} />;
}
