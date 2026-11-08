import type { StatRowBlock } from '@/payload-types';
import { MAPS_URL } from '@/seed/site-settings';

// Shared by the styleguide and the spec: the four outcomes of the design, each under its icon.
export const statRowExample: StatRowBlock = {
  blockType: 'statRow',
  stats: [
    { value: '< 2s', label: 'to load on a phone', icon: 'zap' },
    { value: 'AA', label: 'WCAG 2.2 accessible, every page', icon: 'person-standing' },
    { value: '24/7', label: 'monitored, backed up, patched', icon: 'shield-check' },
    { value: 'Local', label: 'found in Google Maps', icon: 'map-pin', href: MAPS_URL },
  ],
};
