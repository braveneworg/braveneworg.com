import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'article' | 'div' | 'li';
}

export function Card({ as: Tag = 'article', className, ...rest }: CardProps) {
  return <Tag className={cn('border-line flex flex-col gap-4 rounded-lg border bg-white p-6', className)} {...rest} />;
}
