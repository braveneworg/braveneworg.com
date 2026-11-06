import type { TextareaHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

import { controlClasses } from './input';

export function Textarea({ className, rows = 5, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={rows} className={cn(controlClasses, 'min-h-32', className)} {...rest} />;
}
