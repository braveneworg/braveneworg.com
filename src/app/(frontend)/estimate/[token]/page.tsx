/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { cache } from 'react';

import { notFound } from 'next/navigation';
import { connection } from 'next/server';

import type { Metadata } from 'next';

import { EstimateDetail } from '@/components/invoicing/estimate-detail';
import { Container } from '@/components/ui/container';
import { isAdminSession } from '@/lib/admin-session';
import type { EstimateView } from '@/lib/invoice-view';
import { DocumentPageService } from '@/lib/services/DocumentPageService';
import { documentTokenSchema } from '@/lib/validation/invoicing';

/** The estimate behind a token, read once for the metadata and the page, as the invoice page reads its own. */
const loadEstimate = cache(async (token: string): Promise<EstimateView | null> => {
  const parsed = documentTokenSchema.safeParse(token);

  return parsed.success ? DocumentPageService.estimate(parsed.data, { preview: await isAdminSession() }) : null;
});

// Each page is one client's estimate; nothing here is for a crawler, whatever the site's indexing switch says.
const ROBOTS = { index: false, follow: false };

export async function generateMetadata({ params }: PageProps<'/estimate/[token]'>): Promise<Metadata> {
  await connection();

  const estimate = await loadEstimate((await params).token);

  return { title: estimate ? `Estimate ${estimate.number}` : 'Estimate', robots: ROBOTS };
}

/**
 * An estimate's own page: where a client reads what a job is expected to
 * cost, reached only by the link their email carries. Nothing is paid here
 * and nothing is accepted here. In no sitemap, and rendered only at request
 * time, as the invoice page is.
 */
export default async function EstimatePage({ params }: PageProps<'/estimate/[token]'>) {
  await connection();

  const estimate = await loadEstimate((await params).token);

  if (!estimate) {
    notFound();
  }

  return (
    <Container className="max-w-3xl pt-9 md:pt-18">
      <EstimateDetail estimate={estimate} />
    </Container>
  );
}
