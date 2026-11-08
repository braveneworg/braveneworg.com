import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import { CACHE_TAGS } from '@/lib/cache-tags';
import type { Footer, Header, Pricing, SiteSetting } from '@/payload-types';

import { getPayloadClient } from './payload-client';

// One cached function per global: `'use cache'` keys on arguments, and a
// literal slug keeps the Local API's return type exact.

const siteSettings = async (): Promise<SiteSetting> => {
  'use cache';
  cacheTag(CACHE_TAGS.siteSettings);
  cacheLife('days');

  return (await getPayloadClient()).findGlobal({ slug: 'site-settings', depth: 1, overrideAccess: false });
};

const header = async (): Promise<Header> => {
  'use cache';
  cacheTag(CACHE_TAGS.header);
  cacheLife('days');

  return (await getPayloadClient()).findGlobal({ slug: 'header', depth: 1, overrideAccess: false });
};

const footer = async (): Promise<Footer> => {
  'use cache';
  cacheTag(CACHE_TAGS.footer);
  cacheLife('days');

  return (await getPayloadClient()).findGlobal({ slug: 'footer', depth: 1, overrideAccess: false });
};

const pricing = async (): Promise<Pricing> => {
  'use cache';
  cacheTag(CACHE_TAGS.pricing);
  cacheLife('days');

  return (await getPayloadClient()).findGlobal({ slug: 'pricing', depth: 1, overrideAccess: false });
};

export const GlobalsRepository = { siteSettings, header, footer, pricing };
