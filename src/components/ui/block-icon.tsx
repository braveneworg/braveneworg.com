/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import {
  FileText,
  Flag,
  Hammer,
  Home,
  type LucideIcon,
  MapPin,
  MessageCircle,
  PersonStanding,
  ShieldCheck,
  TrendingUp,
  Video,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';

import type { IconName } from '@/lib/fields/icon';

const ICONS = new Map<IconName, LucideIcon>([
  ['zap', Zap],
  ['person-standing', PersonStanding],
  ['shield-check', ShieldCheck],
  ['map-pin', MapPin],
  ['flag', Flag],
  ['hammer', Hammer],
  ['trending-up', TrendingUp],
  ['wrench', Wrench],
  ['video', Video],
  ['message-circle', MessageCircle],
  ['file-text', FileText],
  ['wallet', Wallet],
  ['home', Home],
]);

// The design draws every icon as a 1.75px outline.
const STROKE_WIDTH = 1.75;

interface BlockIconProps {
  /** The name an editor picked in the admin; nothing renders without one. */
  name: IconName | null | undefined;
  size?: number;
  className?: string;
}

/** A decorative outline icon from the set `iconField` offers; the text beside it carries the meaning. */
export const BlockIcon = ({ name, size = 20, className }: BlockIconProps) => {
  const Icon = name ? ICONS.get(name) : undefined;

  if (!Icon) {
    return null;
  }

  return <Icon aria-hidden="true" size={size} strokeWidth={STROKE_WIDTH} className={className} />;
};
