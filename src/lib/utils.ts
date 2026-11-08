import { type ClassValue, clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * The font sizes `src/app/globals.css` adds to the theme. tailwind-merge
 * knows only the default scale, and reads any other `text-*` as a colour, so
 * `text-13` would otherwise lose to `text-ink`.
 */
const BLUEPRINT_FONT_SIZES = ['13', '15', '17', '19', '22', '26', '28', '32', '34', '38', '40', '44', '56'];

/** The named shadows the theme adds, which tailwind-merge would otherwise read as colours. */
const BLUEPRINT_SHADOWS = ['lift'];

const twMerge = extendTailwindMerge({
  extend: { theme: { text: BLUEPRINT_FONT_SIZES, shadow: BLUEPRINT_SHADOWS } },
});

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
