/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cn } from '@/lib/utils';

type Aspect = 'video' | 'square' | 'portrait' | 'photo' | 'phone' | 'desktop';

const ASPECTS = new Map<Aspect, string>([
  ['video', 'aspect-video'],
  ['square', 'aspect-square'],
  ['portrait', 'aspect-[4/5]'],
  ['photo', 'aspect-[4/3]'],
  // A phone screenshot: the design's 200 × 360 slot.
  ['phone', 'aspect-[5/9]'],
  // A desktop screenshot: the slot of the browser frame.
  ['desktop', 'aspect-[16/10]'],
]);

interface ImagePlaceholderProps {
  /** What will go here, e.g. "Headshot". */
  label: string;
  aspect?: Aspect;
  className?: string;
}

/**
 * Holds the space of an image the owner has not supplied yet, at its final
 * shape so nothing shifts when it arrives: the design's dashed slot on the
 * tint. Never filled with stock imagery, and not exposed as an image: screen
 * readers read the label as text.
 */
export function ImagePlaceholder({ label, aspect = 'photo', className }: ImagePlaceholderProps) {
  return (
    <div
      className={cn(
        'border-line-dashed bg-tint text-muted text-13 flex w-full items-center justify-center rounded-lg border-2 border-dashed p-4 text-center font-medium',
        ASPECTS.get(aspect),
        className
      )}
    >
      {label}
      <span className="sr-only"> (image coming soon)</span>
    </div>
  );
}
