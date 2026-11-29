/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { Button } from '@/components/ui/button';
import { toTelHref } from '@/lib/phone';

interface MobileActionBarProps {
  phone: string;
}

/** Call and Get-audit, always in thumb reach below `lg`: the design's bottom bar. */
export const MobileActionBar = ({ phone }: MobileActionBarProps) => (
  <nav
    aria-label="Quick actions"
    className="border-line fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-2.5 border-t bg-white px-4 pt-3 pb-5 lg:hidden print:hidden"
  >
    <Button href={toTelHref(phone)} variant="secondary">
      Call
    </Button>
    <Button href="/audit">Get audit</Button>
  </nav>
);
