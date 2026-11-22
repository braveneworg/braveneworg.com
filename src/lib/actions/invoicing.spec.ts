import { isAdminSession } from '@/lib/admin-session';
import { getPayloadClient } from '@/lib/repositories/payload-client';
import { InvoicingService } from '@/lib/services/InvoicingService';

import { runInvoicingAction } from './invoicing';

vi.mock('@/lib/admin-session', () => ({ isAdminSession: vi.fn() }));
vi.mock('@/lib/repositories/payload-client', () => ({ getPayloadClient: vi.fn() }));
vi.mock('@/lib/services/InvoicingService', () => ({
  InvoicingService: {
    sendInvoice: vi.fn(),
    sendInvoiceAgain: vi.fn(),
    cancelInvoice: vi.fn(),
    duplicateInvoice: vi.fn(),
    recordPayment: vi.fn(),
    sendEstimate: vi.fn(),
    sendEstimateAgain: vi.fn(),
    cancelEstimate: vi.fn(),
    duplicateEstimate: vi.fn(),
    invoiceFromEstimate: vi.fn(),
  },
}));

const ID = '6b034757e09d23c87156344f';
const DONE = { ok: true, message: 'Done.' } as const;
const logger = { error: vi.fn(), warn: vi.fn(), info: vi.fn() };

/** How many times any of the service's functions was called. */
const serviceCalls = (): number =>
  Object.values(InvoicingService).reduce((calls, fn) => calls + vi.mocked(fn).mock.calls.length, 0);

describe('runInvoicingAction', () => {
  beforeEach(() => {
    vi.mocked(isAdminSession).mockResolvedValue(true);
    vi.mocked(getPayloadClient).mockResolvedValue({ logger } as unknown as Awaited<
      ReturnType<typeof getPayloadClient>
    >);
    Object.values(InvoicingService).forEach((fn) => vi.mocked(fn).mockResolvedValue(DONE));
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
    ['send', 'invoice', InvoicingService.sendInvoice],
    ['send', 'estimate', InvoicingService.sendEstimate],
    ['cancel', 'invoice', InvoicingService.cancelInvoice],
    ['cancel', 'estimate', InvoicingService.cancelEstimate],
    ['duplicate', 'invoice', InvoicingService.duplicateInvoice],
    ['duplicate', 'estimate', InvoicingService.duplicateEstimate],
  ] as const)('hands "%s" for an %s to the service, with the document’s id', async (action, kind, fn) => {
    const result = await runInvoicingAction({ action, kind, id: ID });

    expect({ result, called: vi.mocked(fn).mock.calls, calls: serviceCalls() }).toEqual({
      result: DONE,
      called: [[ID]],
      calls: 1,
    });
  });

  it.each([
    ['invoice', InvoicingService.sendInvoiceAgain],
    ['estimate', InvoicingService.sendEstimateAgain],
  ] as const)('sends an %s again to the address it has when none is given', async (kind, fn) => {
    await runInvoicingAction({ action: 'send-again', kind, id: ID });

    expect(vi.mocked(fn).mock.calls).toEqual([[ID, undefined]]);
  });

  it('sends again to a corrected address, trimmed', async () => {
    await runInvoicingAction({ action: 'send-again', kind: 'invoice', id: ID, email: ' casey@example.org ' });

    expect(vi.mocked(InvoicingService.sendInvoiceAgain).mock.calls).toEqual([[ID, 'casey@example.org']]);
  });

  it('treats an empty address as none given', async () => {
    await runInvoicingAction({ action: 'send-again', kind: 'invoice', id: ID, email: '' });

    expect(vi.mocked(InvoicingService.sendInvoiceAgain).mock.calls).toEqual([[ID, undefined]]);
  });

  it('records a payment with the method and the day the owner gave', async () => {
    await runInvoicingAction({ action: 'record-payment', id: ID, method: 'bank-transfer', day: '2026-11-21' });

    expect(vi.mocked(InvoicingService.recordPayment).mock.calls).toEqual([
      [ID, { method: 'bank-transfer', day: '2026-11-21' }],
    ]);
  });

  it('makes an invoice from an estimate', async () => {
    await runInvoicingAction({ action: 'invoice-from-estimate', id: ID });

    expect(vi.mocked(InvoicingService.invoiceFromEstimate).mock.calls).toEqual([[ID]]);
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
    vi.mocked(InvoicingService.cancelInvoice).mockResolvedValue({
      ok: false,
      message: 'A paid invoice cannot be cancelled.',
    });

    expect(await runInvoicingAction({ action: 'cancel', kind: 'invoice', id: ID })).toEqual({
      ok: false,
      message: 'A paid invoice cannot be cancelled.',
    });
  });

  it('says so, and logs, when the service fails', async () => {
    vi.mocked(InvoicingService.sendInvoice).mockRejectedValue(new Error('Mongo: down'));

    expect({
      result: await runInvoicingAction({ action: 'send', kind: 'invoice', id: ID }),
      logged: logger.error.mock.calls[0]?.[1],
    }).toEqual({
      result: {
        ok: false,
        message: 'Something went wrong. Reload the page to see where the document stands before trying again.',
      },
      logged: 'An invoicing action failed',
    });
  });
});
