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
