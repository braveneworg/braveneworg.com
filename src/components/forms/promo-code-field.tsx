'use client';

import { type ChangeEvent, useRef, useState, useTransition } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { applyPromoCode } from '@/lib/actions/apply-promo-code';
import { formatUsd } from '@/lib/format-usd';
import type { PromoQuote } from '@/lib/services/PromoCodeService';

interface PromoCodeFieldProps {
  /** The audit's full price in US dollars. */
  amount: number;
  /** The input's name in the form data; the server reads the code from it at submission. */
  name: string;
  /** A field error from the form: the browser-side check, or the server's at submission. */
  error?: string;
  /** Told the quote once a code is applied, and `undefined` once the code changes again. */
  onQuote?: (quote: PromoQuote | undefined) => void;
  /** Opens the request-a-code modal. */
  onRequestCode: () => void;
}

const ENTER_A_CODE = 'Enter a code to apply.';

/**
 * The promo code input, its Apply button and the price line. Apply asks the
 * server for a preview; the submission reads the code again and fixes the
 * discount then, so the field never has to be applied before submitting.
 * Once a code is applied the offer to request one goes: the visitor has one.
 */
export const PromoCodeField = ({ amount, name, error, onQuote, onRequestCode }: PromoCodeFieldProps) => {
  const input = useRef<HTMLInputElement>(null);
  const [quote, setQuote] = useState<PromoQuote | undefined>(undefined);
  const [applyError, setApplyError] = useState<string | undefined>(undefined);
  const [pending, startTransition] = useTransition();

  const show = (next: PromoQuote | undefined): void => {
    setQuote(next);
    onQuote?.(next);
  };

  const apply = (): void => {
    const typed = input.current?.value.trim() ?? '';

    if (typed === '') {
      setApplyError(ENTER_A_CODE);
      return;
    }

    startTransition(async () => {
      const result = await applyPromoCode(typed);

      if (result.success) {
        setApplyError(undefined);
        show(result.quote);
      } else {
        setApplyError(result.error);
        show(undefined);
      }
    });
  };

  const changed = (_event: ChangeEvent<HTMLInputElement>): void => {
    setApplyError(undefined);

    if (quote) {
      show(undefined);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Field label="Promo code" optional error={error ?? applyError}>
        {(control) => (
          <div className="flex gap-2">
            <Input
              {...control}
              ref={input}
              name={name}
              onChange={changed}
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
