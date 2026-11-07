import { notFound } from 'next/navigation';

import type { Metadata } from 'next';

import { Styleguide } from '@/components/styleguide/styleguide';
import { styleguideEnabled } from '@/lib/styleguide';

export const metadata: Metadata = {
  title: 'Styleguide',
  robots: { index: false, follow: false },
};

export default function StyleguidePage() {
  if (!styleguideEnabled()) {
    notFound();
  }

  return <Styleguide />;
}
