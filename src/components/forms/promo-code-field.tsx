/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { type ChangeEvent, type KeyboardEvent, useState, useTransition } from 'react';

import type { UseFormRegisterReturn } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { applyPromoCode } from '@/lib/actions/apply-promo-code';
import { formatUsd } from '@/lib/format-usd';
import type { PromoQuote } from '@/lib/services/PromoCodeService';

interface PromoCodeFieldProps {
  /** The audit's full price in US dollars. */
  amount: number;
  /** The form's `register('promoCode')`, so the browser-side shape check runs before the server is asked. */
  registration: UseFormRegisterReturn<'promoCode'>;
  /** A field error from the form: the browser-side check, or the server's at submission. */
  error?: string;
  /** Opens the request-a-code modal. */
  onRequestCode: () => void;
}

const ENTER_A_CODE = 'Enter a code to apply.';

/**
 * The promo code input, its Apply button and the price line. Apply asks the
 * server for a preview; the submission reads the code again and fixes the
 * discount then, so the field never has to be applied before submitting.
 * Enter in the input applies rather than submitting, since the email that
 * hands out a code says to press Apply and see the price first. Once a code
 * is applied the offer to request one goes: the visitor has one.
 */
export const PromoCodeField = ({ amount, registration, error, onRequestCode }: PromoCodeFieldProps) => {
  const [typed, setTyped] = useState('');
  const [quote, setQuote] = useState<PromoQuote | undefined>(undefined);
  const [applyError, setApplyError] = useState<string | undefined>(undefined);
  const [pending, startTransition] = useTransition();

  const apply = (): void => {
    if (typed.trim() === '') {
      setApplyError(ENTER_A_CODE);
      return;
    }

    startTransition(async () => {
      const result = await applyPromoCode(typed.trim());

      if (result.success) {
        setApplyError(undefined);
        setQuote(result.quote);
      } else {
        setApplyError(result.error);
        setQuote(undefined);
      }
    });
  };

  const changed = (event: ChangeEvent<HTMLInputElement>): void => {
    setTyped(event.target.value);
    setApplyError(undefined);
    setQuote(undefined);
    void registration.onChange(event);
  };

  const keyed = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      apply();
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Field label="Promo code" optional error={error ?? applyError}>
        {(control) => (
          <div className="flex gap-2">
            <Input
              {...control}
              {...registration}
              onChange={changed}
              onKeyDown={keyed}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="uppercase"
            />
            <Button type="button" variant="secondary" size="sm" onClick={apply} disabled={pending}>
              Apply
            </Button>
          </div>
        )}
      </Field>
      <output className="text-ink block font-semibold">
        {quote
          ? `${formatUsd(quote.amount)} with ${quote.code}, ${quote.percent}% off`
          : `${formatUsd(amount)} for the audit`}
      </output>
      {quote ? null : (
        <p className="text-muted text-sm">
          Don’t have a promo code?{' '}
          <button
            type="button"
            onClick={onRequestCode}
            className="text-ink focus-visible:outline-accent font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Request one
          </button>
        </p>
      )}
    </div>
  );
};
