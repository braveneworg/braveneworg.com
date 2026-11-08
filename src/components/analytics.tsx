import { Analytics as VercelAnalytics } from '@vercel/analytics/next';

/**
 * Vercel Analytics, only when `NEXT_PUBLIC_ANALYTICS` is exactly `vercel`.
 * Off by default: no third-party request unless the owner turns it on.
 */
export const Analytics = () => (process.env.NEXT_PUBLIC_ANALYTICS === 'vercel' ? <VercelAnalytics /> : null);
