/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { browserSentry } from '@/lib/browser-sentry';

// Next runs this file in the browser before the app hydrates, so it stays
// small: it only listens. The SDK itself is fetched once the page has
// settled and is idle (`browser-sentry.ts`).
browserSentry.watch();
