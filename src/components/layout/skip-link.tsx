import { MAIN_HEADING_ID } from '@/components/ui/heading';

/** Jumps past the header to the page's first h1: every h1 carries the id, and a fragment lands on the first. */
export const SkipLink = () => (
  <a
    href={`#${MAIN_HEADING_ID}`}
    className="focus:bg-ink sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:px-4 focus:py-2 focus:text-white"
  >
    Skip to content
  </a>
);
