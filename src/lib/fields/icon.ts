import type { SelectField } from 'payload';

/**
 * The icons the site draws, by lucide name: the outcomes, the packages, the
 * sales conversation, the case study and the audit. `BlockIcon` maps each to
 * its component; adding one means adding it there too.
 */
export const ICON_NAMES = [
  'zap',
  'person-standing',
  'shield-check',
  'map-pin',
  'flag',
  'hammer',
  'trending-up',
  'wrench',
  'video',
  'message-circle',
  'file-text',
  'wallet',
  'home',
] as const;

export type IconName = (typeof ICON_NAMES)[number];

interface IconFieldOptions {
  name?: string;
  description?: string;
}

/** An optional icon, chosen by name from the set the site draws. */
export const iconField = ({ name = 'icon', description }: IconFieldOptions = {}): SelectField => ({
  name,
  type: 'select',
  required: false,
  options: [...ICON_NAMES],
  ...(description ? { admin: { description } } : {}),
});
