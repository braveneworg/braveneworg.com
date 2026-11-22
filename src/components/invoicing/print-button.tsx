'use client';

import { Printer } from 'lucide-react';

import { Button } from '@/components/ui/button';

/**
 * Opens the browser's print dialog, which is also how a client saves a PDF:
 * the site makes none, and the page is laid out to print cleanly. Left off
 * the printed page itself.
 */
export const PrintButton = () => (
  <Button variant="ghost" size="sm" className="self-start print:hidden" onClick={() => globalThis.print()}>
    <Printer aria-hidden className="text-orange-deep size-4" />
    <span>Print or save as PDF</span>
  </Button>
);
