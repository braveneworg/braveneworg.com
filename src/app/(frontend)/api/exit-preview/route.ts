/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';

export async function GET() {
  try {
    (await draftMode()).disable();
  } catch {
    return new Response('Could not leave preview', { status: 500 });
  }

  // Outside the try: `redirect` works by throwing.
  redirect('/');
}
