import type { SiteSetting } from '@/payload-types';

/** The Maps URL API search for the town, which opens in the app or the browser. Every mention of the town links here. */
export const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=Wake+Forest%2C+NC';

export const siteSettingsSeed: Omit<SiteSetting, 'id'> = {
  businessName: 'Brave New Org',
  description: 'Brave New Org builds fast, mobile-first websites for local service businesses in the Triangle.',
  // TODO: real phone number pending from the owner. 555-0100 is reserved for
  // fiction, so the placeholder can never ring a real line.
  phone: '(919) 555-0100',
  // The owner's public address, shown in the footer and on the contact page.
  // Messages from the contact form go to CONTACT_NOTIFY_EMAIL instead.
  email: 'web@braveneworg.com',
  locality: 'Wake Forest',
  region: 'NC',
  mapsUrl: MAPS_URL,
};
