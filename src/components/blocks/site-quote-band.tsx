/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import type { QuoteBandBlock } from '@/payload-types';

import { QuoteBand } from './quote-band';

/**
 * The quote band as a page draws it: the block's sentence, with the phone
 * and the public email read from Site settings. The block stores neither,
 * so a change in Site settings reaches every band.
 */
export const SiteQuoteBand = async (block: QuoteBandBlock) => {
  const { phone, email } = await GlobalsRepository.siteSettings();

  return <QuoteBand {...block} phone={phone} email={email} />;
};
