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
