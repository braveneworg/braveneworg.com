import type { QuoteBandBlock } from '@/payload-types';
import { quoteBand } from '@/seed/pages';
import { siteSettingsSeed } from '@/seed/site-settings';

// Shared by the styleguide and the spec: the band as the seed puts it on the home and Services pages, with the
// sentence the owner approved.
export const quoteBandExample: QuoteBandBlock = quoteBand;

// What the band takes from Site settings on a page: the number its Call button dials and the public email.
export const quoteBandContact = { phone: siteSettingsSeed.phone, email: siteSettingsSeed.email };
