/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import 'server-only';

import {
  estimateSending,
  type EstimateView,
  estimateView,
  invoiceSending,
  type InvoiceView,
  invoiceView,
  type Sender,
  senderFrom,
} from '@/lib/invoice-view';
import { totalOf } from '@/lib/invoicing';
import { logger } from '@/lib/logger';
import type { StoredPromo } from '@/lib/promo-code';
import { EstimatesRepository } from '@/lib/repositories/EstimatesRepository';
import { GlobalsRepository } from '@/lib/repositories/GlobalsRepository';
import { InvoicesRepository } from '@/lib/repositories/InvoicesRepository';
import { InvoicePaymentService } from '@/lib/services/InvoicePaymentService';
import { PromoCodeService } from '@/lib/services/PromoCodeService';
import type { Invoice } from '@/payload-types';

/**
 * What the page behind a token shows: an invoice with where its payment
 * stands, or an estimate. A draft has no public page, so to a visitor its
 * token answers nothing. A signed-in admin is shown the draft as it would be
 * sent now, drawn from the very stamp sending writes
 * (`invoiceSending`): the preview is the document the client will get.
 */

interface PageOptions {
  /** A signed-in admin is looking, so a draft may be shown. */
  preview: boolean;
}

/** A draft being previewed, an invoice that is cancelled, or where a sent one's payment stands. */
export type InvoicePageStanding = 'draft' | 'unpaid' | 'processing' | 'paid' | 'cancelled';

export interface InvoicePage {
  invoice: InvoiceView;
  standing: InvoicePageStanding;
}

const sender = async (): Promise<Sender> => senderFrom(await GlobalsRepository.siteSettings());

/** The code the owner placed, at what it is worth now. Sending refuses a code this cannot quote; the preview shows none. */
const placedPromo = async ({ promoCode, lineItems }: Invoice): Promise<StoredPromo | undefined> => {
  const quote = promoCode ? await PromoCodeService.quote(promoCode, totalOf(lineItems)) : null;

  return quote ? { code: quote.code, percent: quote.percent } : undefined;
};

const draftPreview = async (draft: Invoice): Promise<InvoicePage> => {
  const now = new Date().toISOString();
  const sending = invoiceSending(draft, { now, sender: await sender(), promo: await placedPromo(draft) });

  return { invoice: invoiceView({ ...draft, ...sending }, now), standing: 'draft' };
};

/**
 * Where a sent or paid invoice's payment stands, for its page. Stripe may be
 * out of reach, and the page still has to open: it is drawn as unpaid, and
 * the pay step, which asks Stripe again before it opens anything, meets the
 * failure itself.
 */
const standingOf = async (invoice: Invoice): Promise<InvoicePageStanding> => {
  try {
    return await InvoicePaymentService.standing(invoice);
  } catch (error) {
    logger.error('An invoice’s payment could not be read for its page', { err: error, invoiceId: invoice.id });

    return 'unpaid';
  }
};

const invoice = async (token: string, { preview }: PageOptions): Promise<InvoicePage | null> => {
  const stored = await InvoicesRepository.findByToken(token);

  if (!stored) {
    return null;
  }

  if (stored.status === 'draft') {
    return preview ? draftPreview(stored) : null;
  }

  return {
    invoice: invoiceView(stored, new Date()),
    standing: stored.status === 'cancelled' ? 'cancelled' : await standingOf(stored),
  };
};

const estimate = async (token: string, { preview }: PageOptions): Promise<EstimateView | null> => {
  const stored = await EstimatesRepository.findByToken(token);

  if (!stored) {
    return null;
  }

  if (stored.status !== 'draft') {
    return estimateView(stored);
  }

  return preview
    ? estimateView({ ...stored, ...estimateSending({ now: new Date().toISOString(), sender: await sender() }) })
    : null;
};

export const DocumentPageService = { invoice, estimate };
