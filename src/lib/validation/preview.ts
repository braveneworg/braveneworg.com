import { z } from 'zod';

import { PREVIEW_COLLECTIONS } from '@/lib/routed-collections';

// Slug characters only: the slug becomes part of a redirect path, so anything
// that could leave the site (`//host`, `../`) or add a query is refused here.
const SLUG = /^[a-z0-9-]+$/;

/** Query parameters of `/api/preview`, as `src/lib/preview-url.ts` builds them. */
export const previewParamsSchema = z.object({
  secret: z.string(),
  collection: z.enum(PREVIEW_COLLECTIONS),
  slug: z.string().regex(SLUG),
});
