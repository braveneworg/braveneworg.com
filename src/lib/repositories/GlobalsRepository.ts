import 'server-only';

import { CACHE_TAGS } from '@/lib/cache-tags';

import { createGlobalReader } from './global-reader';

export const GlobalsRepository = {
  siteSettings: createGlobalReader('site-settings', CACHE_TAGS.siteSettings),
  header: createGlobalReader('header', CACHE_TAGS.header),
  footer: createGlobalReader('footer', CACHE_TAGS.footer),
  pricing: createGlobalReader('pricing', CACHE_TAGS.pricing),
};
