/**
 * Seeds the CMS with the business-plan copy, packages and towns. Safe to run
 * again: every document is matched by slug and updated in place, except blog
 * posts and promo codes, which are created once and then left to the admin.
 *
 *   pnpm seed        # reads .env through `tsx --env-file`
 */
import config from '@payload-config';
import { getPayload } from 'payload';

import { runSeed } from '@/seed/run';

const payload = await getPayload({ config });

try {
  const summary = await runSeed(payload);
  payload.logger.info({ summary }, 'Seed complete');
  process.exit(0);
} catch (error) {
  payload.logger.error({ err: error }, 'Seed failed');
  process.exit(1);
}
