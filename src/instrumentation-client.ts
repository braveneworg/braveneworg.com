import { browserSentry } from '@/lib/browser-sentry';

// Next runs this file in the browser before the app hydrates, so it stays
// small: it only listens. The SDK itself is fetched once the page has
// settled and is idle (`browser-sentry.ts`).
browserSentry.watch();
