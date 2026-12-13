/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import type { QuoteRequest } from '@/payload-types';

import { closedStore } from './closed-store';

export type NewQuoteRequest = RequiredDataFromCollectionSlug<'quote-requests'>;

const store = closedStore('quote-requests');

/** A closed store: requests are written by the quote form and read only in the admin. */
export const QuoteRequestsRepository = {
  create: (data: NewQuoteRequest): Promise<QuoteRequest> => store.create(data),
};
