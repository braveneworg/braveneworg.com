/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';

import { matchesPreviewSecret } from '@/lib/preview-secret';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { documentPath } from '@/lib/routed-collections';
import { previewParamsSchema } from '@/lib/validation/preview';

/**
 * The admin's live preview pane and Preview button land here. A matching
 * secret from a browser signed in to the admin turns on draft mode and
 * redirects to the document's page, which then reads the latest draft. The
 * session is checked too because the secret travels in the preview URL, which
 * can leak through browser history or logs.
 */
export async function GET(request: NextRequest) {
  const parsed = previewParamsSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));

  if (!parsed.success) {
    return new Response('Invalid preview request', { status: 400 });
  }

  const { secret, collection, slug } = parsed.data;

  if (!matchesPreviewSecret(secret)) {
    return new Response('Invalid preview secret', { status: 401 });
  }

  try {
    const { user } = await (await getPayloadClient()).auth({ headers: request.headers });

    if (!user) {
      return new Response('Sign in to the admin to preview', { status: 401 });
    }

    (await draftMode()).enable();
  } catch {
    return new Response('Preview is unavailable', { status: 500 });
  }

  // Outside the try: `redirect` works by throwing.
  redirect(documentPath(collection, slug));
}
