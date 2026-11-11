import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

export const controlClasses =
  'border-line text-ink placeholder:text-muted focus-visible:border-accent focus-visible:outline-accent aria-invalid:border-red-700 w-full rounded-md border bg-white px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-offset-1';

/** Takes `ref` as a prop, as React 19 passes it, so a form can read the control. */
export function Input({ className, type = 'text', ...rest }: ComponentProps<'input'>) {
  return <input type={type} className={cn(controlClasses, 'min-h-11', className)} {...rest} />;
}
