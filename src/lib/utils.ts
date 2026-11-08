import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * The font sizes `src/app/globals.css` adds to the theme. tailwind-merge
 * knows only the default scale, and reads any other `text-*` as a colour, so
 * `text-13` would otherwise lose to `text-ink`.
 */
const BLUEPRINT_FONT_SIZES = ['13', '15', '17', '19', '22', '26', '28', '32', '34', '38', '40', '56'];

/** The box shadows `globals.css` adds; unregistered, `shadow-menu` reads as a shadow colour the same way. */
const BLUEPRINT_SHADOWS = ['menu'];

const twMerge = extendTailwindMerge({
  extend: { theme: { shadow: BLUEPRINT_SHADOWS, text: BLUEPRINT_FONT_SIZES } },
});

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
