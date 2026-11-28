/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import './globals.css';

import { useEffect } from 'react';

import { browserSentry } from '@/lib/browser-sentry';

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

/**
 * Shown only when a root layout itself fails, the site's or the admin's, so
 * it draws its own document and leans on nothing either layout provides.
 * `error.tsx` in the site's segment handles every other error. As there, the
 * error itself is never shown.
 */
export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    void browserSentry.report(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="text-ink flex min-h-full flex-col items-start gap-6 bg-white p-6 text-base leading-normal">
        <main className="flex flex-col items-start gap-6">
          <h1 className="text-3xl font-semibold">Something went wrong</h1>
          <p>This page did not load. Try again in a moment.</p>
          <button className="border-ink rounded-sm border px-4 py-2 font-semibold" onClick={retry} type="button">
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
