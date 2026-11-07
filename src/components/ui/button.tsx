import Link from 'next/link';

import { cva, type VariantProps } from 'class-variance-authority';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';

import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'font-display inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-base font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      variant: {
        primary: 'bg-accent hover:bg-ink focus-visible:outline-accent text-white',
        secondary: 'border-ink text-ink hover:bg-tint focus-visible:outline-accent border bg-white',
        ghost: 'text-ink focus-visible:outline-accent px-2 underline underline-offset-4 hover:no-underline',
      },
      size: {
        md: '',
        lg: 'min-h-12 px-6 text-lg',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  }
);

type Variants = VariantProps<typeof buttonVariants>;

type LinkButtonProps = Variants & AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
type NativeButtonProps = Variants & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

export type ButtonProps = LinkButtonProps | NativeButtonProps;

/**
 * One look for every call to action. With an `href` it is a link (a
 * client-side `next/link` for site paths); without one it is a `<button>`,
 * `type="button"` unless told otherwise.
 */
export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant, size, className, href, children, ...rest } = props;
    const classes = cn(buttonVariants({ variant, size }), className);

    return href.startsWith('/') ? (
      <Link href={href} className={classes} {...rest}>
        {children}
      </Link>
    ) : (
      <a href={href} className={classes} {...rest}>
        {children}
      </a>
    );
  }

  const { variant, size, className, type = 'button', ...rest } = props;

  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...rest} />;
}
