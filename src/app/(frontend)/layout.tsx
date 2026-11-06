import '../globals.css';

import { IBM_Plex_Sans, Manrope } from 'next/font/google';

import type { Metadata } from 'next';

import { cn } from '@/lib/utils';

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-manrope',
  display: 'swap',
  adjustFontFallback: true,
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-sans',
  display: 'swap',
  adjustFontFallback: true,
});

export const metadata: Metadata = {
  title: 'Brave New Org',
  description: 'Brave New Org builds fast, mobile-first websites for local service businesses in the Triangle.',
};

export default function FrontendLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={cn('h-full antialiased', manrope.variable, ibmPlexSans.variable)}>
      <body className="font-text text-ink flex min-h-full flex-col bg-white">
        <a
          href="#main-content"
          className="focus:bg-ink sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <main id="main-content" className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}
