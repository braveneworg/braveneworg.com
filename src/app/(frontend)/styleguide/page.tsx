/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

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
