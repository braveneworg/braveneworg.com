/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

'use client';

import { type ChangeEvent, type KeyboardEvent, useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { applyInvoicePromoCode } from '@/lib/actions/invoice-payment';

interface InvoicePromoCodeProps {
  /** The invoice's token. */
  token: string;
}

const ENTER_A_CODE = 'Enter a code to apply.';

/**
 * The promo code field of the invoice page, shown only while the invoice
 * holds no code: where the owner placed one, there is no field at all.
 * Apply here is no preview. It is the Redemption: the code is fixed on the
 * invoice, and the hint says so before the button is pressed. On success the
 * page is drawn again, since the discount, the amount owed and the pay
 * button's amount are the server's to state. Not a form: Enter applies.
 */
export const InvoicePromoCode = ({ token }: InvoicePromoCodeProps) => {
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [pending, startTransition] = useTransition();
  const { refresh } = useRouter();

  const apply = (): void => {
    const code = typed.trim();

    if (code === '') {
      setError(ENTER_A_CODE);
      return;
    }

    startTransition(async () => {
      const result = await applyInvoicePromoCode(token, code);

      if (result.success) {
        refresh();
      } else {
        setError(result.error);
      }
    });
  };

  const changed = (event: ChangeEvent<HTMLInputElement>): void => {
    setTyped(event.target.value);
    setError(undefined);
  };

  const keyed = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      apply();
    }
  };

  return (
    <Field
      label="Promo code"
      optional
      hint="Once applied, a code stays on this invoice and cannot be changed for another."
      error={error}
    >
      {(control) => (
        <div className="flex max-w-md gap-2">
          <Input
            {...control}
            value={typed}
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
  );
};
