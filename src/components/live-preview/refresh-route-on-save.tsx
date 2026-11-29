/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { useRouter } from 'next/navigation';

import { RefreshRouteOnSave as PayloadRefreshRouteOnSave } from '@payloadcms/live-preview-react';

interface RefreshRouteOnSaveProps {
  /** The origin the admin runs on; save messages from anywhere else are ignored. */
  serverURL: string;
}

/**
 * Rendered only in draft mode. When the admin's live preview pane saves a
 * draft, the route re-renders on the server and shows it.
 */
export const RefreshRouteOnSave = ({ serverURL }: RefreshRouteOnSaveProps) => {
  const router = useRouter();

  return <PayloadRefreshRouteOnSave refresh={() => router.refresh()} serverURL={serverURL} />;
};
