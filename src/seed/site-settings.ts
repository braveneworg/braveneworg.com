/* Copyright (c) 2026 Brave New Org, LLC. All rights reserved.
 * This file is the site's content, not code, and is not covered by the
 * Mozilla Public License 2.0. See NOTICE.md. */

import { SITE_DESCRIPTION } from '@/lib/seo/metadata';
import type { SiteSetting } from '@/payload-types';

/** The Maps URL API search for the town, which opens in the app or the browser. Every mention of the town links here. */
export const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Wake+Forest%2C+NC';

export const siteSettingsSeed: Omit<SiteSetting, 'id'> = {
  businessName: 'Brave New Org, LLC',
  // The founder, as the About page names them: who an invoice or an estimate gives as the person to contact.
  ownerName: 'Michaux Kelley',
  // The layout's own sentence, so the structured data and the meta description agree.
  description: SITE_DESCRIPTION,
  // The owner's business line, as entered in Site settings.
  phone: '(919) 434-7561',
  // The owner's public address, shown in the footer and on the contact page.
  // Messages from the contact form go to CONTACT_NOTIFY_EMAIL instead.
  email: 'web@braveneworg.com',
  locality: 'Wake Forest',
  region: 'NC',
  mapsUrl: MAPS_URL,
};
