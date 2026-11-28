/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

import type { DataFromGlobalSlug, GlobalSlug } from 'payload';

import type { CacheTag } from '@/lib/cache-tags';

import { getPayloadClient } from './payload-client';
import { priced, PRICED_TAG } from './priced';

/**
 * A visitor's read of one global, cached for days under its tag. The cached
 * function is a closure, so the slug joins its cache key and two globals
 * never share an entry. The price tokens in its copy are written as the
 * prices the owner set, so it carries the pricing tag too.
 */
export const createGlobalReader =
  <TSlug extends GlobalSlug>(slug: TSlug, tag: CacheTag): (() => Promise<DataFromGlobalSlug<TSlug>>) =>
  async () => {
    'use cache';
    cacheTag(...new Set([tag, PRICED_TAG]));
    cacheLife('days');

    return priced(await (await getPayloadClient()).findGlobal({ slug, depth: 1, overrideAccess: false }));
  };
