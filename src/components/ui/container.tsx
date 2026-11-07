import type { HTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

interface ContainerProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'header' | 'footer' | 'nav';
}

/** The site's content width with mobile-first side padding. */
export function Container({ as: Tag = 'div', className, ...rest }: ContainerProps) {
  return <Tag className={cn('mx-auto w-full max-w-6xl px-5 sm:px-8', className)} {...rest} />;
}
