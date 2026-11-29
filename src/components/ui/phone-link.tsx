/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
