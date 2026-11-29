/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { CACHE_TAGS } from '@/lib/cache-tags';

import { createGlobalReader } from './global-reader';

export const GlobalsRepository = {
  siteSettings: createGlobalReader('site-settings', CACHE_TAGS.siteSettings),
  header: createGlobalReader('header', CACHE_TAGS.header),
  footer: createGlobalReader('footer', CACHE_TAGS.footer),
  pricing: createGlobalReader('pricing', CACHE_TAGS.pricing),
};
