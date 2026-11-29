/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { openConsentSettings } from '@/lib/analytics-consent';
import { cn } from '@/lib/utils';

interface ConsentSettingsButtonProps {
  className?: string;
}

/**
 * Asks the analytics question again, so an answer can be changed as easily
 * as it was given. A button, not a link: it opens the banner on this page.
 */
export const ConsentSettingsButton = ({ className }: ConsentSettingsButtonProps) => (
  <button type="button" onClick={openConsentSettings} className={cn('cursor-pointer', className)}>
    Cookie settings
  </button>
);
