import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

export function Badge({ className, ...rest }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'bg-tint text-ink inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold',
        className
      )}
      {...rest}
    />
  );
}
