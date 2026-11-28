/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cva, type VariantProps } from 'class-variance-authority';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';

import { isAuditPath } from '@/lib/audit-cta';
import { cn } from '@/lib/utils';

import { AnyLink } from './any-link';

/**
 * Every button in the design is set in the text face with 6px corners and a
 * fixed minimum height: 44px (`sm`) in the header, 48px (`md`) in cards and
 * the action bar, 52px growing to 56px (`lg`) in the hero and the audit band.
 * `on-ink` is the outlined button on a navy band, `ink` the navy button on
 * white, `white` the white button on the accent band. `audit` is the one
 * orange button, navy text on the orange, lighter under the pointer: the
 * request for an audit and the payment for it, and nothing else. The variant
 * is listed after the size so its weight and padding win.
 */
export const buttonVariants = cva(
  'font-text inline-flex items-center justify-center gap-2 rounded-md py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-60',
  {
    variants: {
      size: {
        sm: 'min-h-11 px-4 text-15',
        md: 'min-h-12 px-5.5 text-15',
        lg: 'min-h-13 px-7 text-17 md:min-h-14 md:text-lg',
      },
      variant: {
        primary: 'bg-accent hover:bg-accent-deep focus-visible:outline-accent font-bold text-white',
        secondary: 'border-ink text-ink hover:bg-tint focus-visible:outline-accent border-[1.5px] bg-white font-bold',
        'on-ink':
          'border-ink-line border-[1.5px] font-semibold text-white hover:bg-white/10 focus-visible:outline-white',
        ink: 'bg-ink hover:bg-accent focus-visible:outline-accent font-semibold text-white',
        white: 'text-ink hover:bg-tint bg-white font-bold focus-visible:outline-white',
        ghost:
          'text-ink focus-visible:outline-accent px-2 font-semibold underline underline-offset-4 hover:no-underline',
        audit: 'bg-orange hover:bg-orange-light text-ink focus-visible:outline-accent font-bold',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  }
);

type Variants = VariantProps<typeof buttonVariants>;

// Where a link opens is `AnyLink`'s to decide, from its address: a button takes no `target` and no `rel`.
type LinkButtonProps = Variants & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'rel' | 'target'> & { href: string };
type NativeButtonProps = Variants & ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

export type ButtonProps = LinkButtonProps | NativeButtonProps;

/**
 * One look for every call to action. With an `href` it is a link, drawn by
 * `AnyLink`: through the router for a site path, in a new tab and closed by
 * the up-right arrow for an outside link. Without one it is a `<button>`,
 * `type="button"` unless told otherwise. A link to the audit page is the
 * `audit` button wherever it stands and whatever variant it was given, so
 * every way into the audit looks the same.
 */
export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant, size, className, href, children, ...rest } = props;
    const classes = cn(buttonVariants({ variant: isAuditPath(href) ? 'audit' : variant, size }), className);

    return (
      <AnyLink href={href} className={classes} {...rest}>
        {children}
      </AnyLink>
    );
  }

  const { variant, size, className, type = 'button', ...rest } = props;

  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...rest} />;
}
