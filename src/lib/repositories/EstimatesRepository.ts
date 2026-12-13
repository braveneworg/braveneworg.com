/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import type { RequiredDataFromCollectionSlug } from 'payload';

import type { Estimate } from '@/payload-types';

import { closedStore } from './closed-store';

export type NewEstimate = RequiredDataFromCollectionSlug<'estimates'>;

/** What a service may write on a stored estimate: any of its fields, the ones the admin cannot touch included. */
export type EstimateChange = Partial<NewEstimate>;

const store = closedStore('estimates');

/**
 * A closed store, for the reasons `InvoicesRepository` gives: an estimate is
 * closed to the public and fixed once sent, so `InvoicingService` is the one
 * writer of a sent one.
 */
export const EstimatesRepository = {
  create: (data: NewEstimate): Promise<Estimate> => store.create(data),
  findByToken: (token: string): Promise<Estimate | null> => store.findOne({ token: { equals: token } }),
  findById: (id: string): Promise<Estimate | null> => store.findById(id),
  update: (id: string, data: EstimateChange): Promise<Estimate> => store.update(id, data),
};
