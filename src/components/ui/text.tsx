import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

export const textVariants = cva('font-text', {
  variants: {
    size: {
      lead: 'text-lg leading-relaxed sm:text-xl',
      body: 'text-base leading-relaxed',
      small: 'text-sm leading-normal',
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
