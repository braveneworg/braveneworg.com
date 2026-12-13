/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { isAdminSession } from '@/lib/admin-session';
import { logger } from '@/lib/logger';
import { InvoicingService } from '@/lib/services/InvoicingService';

import { runInvoicingAction } from './invoicing';

vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@/lib/admin-session', () => ({ isAdminSession: vi.fn() }));
vi.mock('@/lib/services/InvoicingService', () => ({ InvoicingService: { perform: vi.fn() } }));

const ID = '6b034757e09d23c87156344f';
const DONE = { ok: true, message: 'Done.' } as const;

/** How many times the service was asked for anything. */
const serviceCalls = (): number => vi.mocked(InvoicingService.perform).mock.calls.length;

/** What the service was asked to do, without the moment it was handed. */
const asked = (): unknown[] => vi.mocked(InvoicingService.perform).mock.calls.map(([input]) => input);

describe('runInvoicingAction', () => {
  beforeEach(() => {
    vi.mocked(isAdminSession).mockResolvedValue(true);
    vi.mocked(InvoicingService.perform).mockResolvedValue(DONE);
  });

  // A Server Action is a public endpoint: anyone can post to it. The admin's own access rules do not reach here,
  // so the action asks for itself, before it reads a word of what was posted.
  it('refuses anyone not signed in to the admin, and touches nothing', async () => {
    vi.mocked(isAdminSession).mockResolvedValue(false);

    expect({
      result: await runInvoicingAction({ action: 'send', kind: 'invoice', id: ID }),
      calls: serviceCalls(),
    }).toEqual({ result: { ok: false, message: 'Sign in to the admin to do this.' }, calls: 0 });
  });

  it.each([
    ['send', 'invoice'],
    ['send', 'estimate'],
    ['cancel', 'invoice'],
    ['cancel', 'estimate'],
    ['duplicate', 'invoice'],
    ['duplicate', 'estimate'],
  ] as const)('hands "%s" for an %s to the service, with the document’s id', async (action, kind) => {
    const result = await runInvoicingAction({ action, kind, id: ID });

    expect({ result, asked: asked() }).toEqual({ result: DONE, asked: [{ action, kind, id: ID }] });
  });

  // The service reads no clock of its own: the action says what moment it is.
  it('hands the service the moment the owner asked', async () => {
    const before = Date.now();

    await runInvoicingAction({ action: 'send', kind: 'invoice', id: ID });

    const at = vi.mocked(InvoicingService.perform).mock.calls[0]?.[1]?.getTime() ?? 0;

    expect(at >= before && at <= Date.now()).toBe(true);
  });

  it.each(['invoice', 'estimate'] as const)(
    'sends an %s again to the address it has when none is given',
    async (kind) => {
      await runInvoicingAction({ action: 'send-again', kind, id: ID });

      expect(asked()).toEqual([{ action: 'send-again', kind, id: ID, email: undefined }]);
    }
  );

  it('sends again to a corrected address, trimmed', async () => {
    await runInvoicingAction({ action: 'send-again', kind: 'invoice', id: ID, email: ' casey@example.org ' });

    expect(asked()).toEqual([{ action: 'send-again', kind: 'invoice', id: ID, email: 'casey@example.org' }]);
  });

  it('treats an empty address as none given', async () => {
    await runInvoicingAction({ action: 'send-again', kind: 'invoice', id: ID, email: '' });

    expect(asked()).toEqual([{ action: 'send-again', kind: 'invoice', id: ID, email: undefined }]);
  });

  it('records a payment with the method and the day the owner gave', async () => {
    await runInvoicingAction({ action: 'record-payment', id: ID, method: 'bank-transfer', day: '2026-11-21' });

    expect(asked()).toEqual([{ action: 'record-payment', id: ID, method: 'bank-transfer', day: '2026-11-21' }]);
  });

  it('makes an invoice from an estimate', async () => {
    await runInvoicingAction({ action: 'invoice-from-estimate', id: ID });

    expect(asked()).toEqual([{ action: 'invoice-from-estimate', id: ID }]);
  });

  it.each([
    ['an action it does not know', { action: 'delete', kind: 'invoice', id: ID }],
    ['a kind it does not know', { action: 'send', kind: 'receipt', id: ID }],
    ['an id that is not a document id', { action: 'send', kind: 'invoice', id: '../users' }],
    ['an id that is a query, not a string', { action: 'cancel', kind: 'invoice', id: { $ne: null } }],
    ['an address that is not one', { action: 'send-again', kind: 'invoice', id: ID, email: 'casey' }],
    // Stripe's payments are the webhook's to record, never a hand's.
    ['a payment said to be by Stripe', { action: 'record-payment', id: ID, method: 'stripe', day: '2026-11-21' }],
    ['a day that is not a date', { action: 'record-payment', id: ID, method: 'check', day: '2026-02-30' }],
    ['a day in another shape', { action: 'record-payment', id: ID, method: 'check', day: '11/21/2026' }],
    ['nothing at all', undefined],
  ])('refuses %s, and touches nothing', async (_, input) => {
    expect({ result: await runInvoicingAction(input), calls: serviceCalls() }).toEqual({
      result: { ok: false, message: 'That request was not understood. Reload the page and try again.' },
      calls: 0,
    });
  });

  it('passes the service’s refusal on in its own words', async () => {
    vi.mocked(InvoicingService.perform).mockResolvedValue({
      ok: false,
      message: 'A paid invoice cannot be cancelled.',
    });

    expect(await runInvoicingAction({ action: 'cancel', kind: 'invoice', id: ID })).toEqual({
      ok: false,
      message: 'A paid invoice cannot be cancelled.',
    });
  });

  it('says so, and logs, when the service fails', async () => {
    vi.mocked(InvoicingService.perform).mockRejectedValue(new Error('Mongo: down'));

    expect({
      result: await runInvoicingAction({ action: 'send', kind: 'invoice', id: ID }),
      logged: vi.mocked(logger.error).mock.calls[0]?.[0],
    }).toEqual({
      result: {
        ok: false,
        message: 'Something went wrong. Reload the page to see where the document stands before trying again.',
      },
      logged: 'An invoicing action failed',
    });
  });
});
