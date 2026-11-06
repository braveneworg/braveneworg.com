import { Phone } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { toTelHref } from '@/lib/phone';

interface MobileActionBarProps {
  phone: string;
}

/** Call and Get-audit, always in thumb reach below `md`. */
export const MobileActionBar = ({ phone }: MobileActionBarProps) => (
  <nav
    aria-label="Quick actions"
    className="border-line fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 gap-3 border-t bg-white px-4 py-3 md:hidden"
  >
    <Button href={toTelHref(phone)} variant="secondary">
      <Phone aria-hidden="true" size={18} />
      Call
    </Button>
    <Button href="/audit">Get audit</Button>
  </nav>
);
