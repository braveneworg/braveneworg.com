import type { AnchorHTMLAttributes } from 'react';

import { toTelHref } from '@/lib/phone';

interface PhoneLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** As displayed, e.g. "(919) 555-0100". */
  phone: string;
}

/** A `tel:` link. Shows the number unless given children. */
export function PhoneLink({ phone, children, ...rest }: PhoneLinkProps) {
  return (
    <a href={toTelHref(phone)} {...rest}>
      {children ?? phone}
    </a>
  );
}
