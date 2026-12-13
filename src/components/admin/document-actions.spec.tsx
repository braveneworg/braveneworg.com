/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { useRouter } from 'next/navigation';

import { useDocumentInfo, useFormFields, useFormModified } from '@payloadcms/ui';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { runInvoicingAction } from '@/lib/actions/invoicing';
import { actionsOpenTo, type OwnerAction } from '@/lib/document-lifecycle';
import { ESTIMATE_STATUSES, INVOICE_STATUSES } from '@/lib/invoicing';

import { DocumentActions } from './document-actions';

vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));
vi.mock('@/lib/actions/invoicing', () => ({ runInvoicingAction: vi.fn() }));
// Payload's admin package is replaced whole: the panel is tested on what it does with the document it is told
// about, and the admin's own form, config and button are Payload's to test.
vi.mock('@payloadcms/ui', () => ({
  useDocumentInfo: vi.fn(),
  useFormFields: vi.fn(),
  useFormModified: vi.fn(),
  useConfig: () => ({ config: { routes: { admin: '/admin' } } }),
  Button: ({
    children,
    onClick,
    disabled,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

const ID = '6b034757e09d23c87156344f';
const refresh = vi.fn();
const push = vi.fn();

interface Scene {
  collectionSlug?: 'invoices' | 'estimates';
  id?: string;
  status?: string;
  number?: string;
  modified?: boolean;
}

/** Draws the panel inside a document as the admin would describe it. */
const renderPanel = ({
  collectionSlug = 'invoices',
  id = ID,
  status = 'draft',
  number = collectionSlug === 'invoices' ? 'INV-1005' : 'EST-1002',
  modified = false,
}: Scene = {}): ReturnType<typeof userEvent.setup> => {
  const fields = {
    status: { value: status },
    number: { value: number },
    clientEmail: { value: 'casey@example.com' },
  };

  vi.mocked(useDocumentInfo).mockReturnValue({ id, collectionSlug } as unknown as ReturnType<typeof useDocumentInfo>);
  vi.mocked(useFormFields).mockImplementation((selector) =>
    selector([fields, vi.fn()] as unknown as Parameters<typeof selector>[0])
  );
  vi.mocked(useFormModified).mockReturnValue(modified);
  render(<DocumentActions />);

  return userEvent.setup();
};

const buttons = (): (string | null)[] => screen.getAllByRole('button').map(({ textContent }) => textContent);

const press = (user: ReturnType<typeof userEvent.setup>, name: string): Promise<void> =>
  user.click(screen.getByRole('button', { name }));

describe('DocumentActions', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-22T20:00:00.000Z'));
    vi.mocked(useRouter).mockReturnValue({ refresh, push } as unknown as ReturnType<typeof useRouter>);
    vi.mocked(runInvoicingAction).mockResolvedValue({ ok: true, message: 'INV-1005 was sent to casey@example.com.' });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // The number is given when the draft is first saved, and there is nothing to send before that.
  it('says to save first, and offers nothing, on a document that is not stored yet', () => {
    renderPanel({ id: '' });

    expect({
      words: screen.getByText('Save this draft to give it a number. Then preview it and send it from here.').tagName,
      buttons: screen.queryAllByRole('button').length,
    }).toEqual({ words: 'P', buttons: 0 });
  });

  describe('on a draft', () => {
    it('offers to send it, and nothing else', () => {
      renderPanel();

      expect(buttons()).toEqual(['Send…']);
    });

    // Default: Send asks for confirmation first.
    it('asks before sending, naming the document, the address and what sending means', async () => {
      const user = renderPanel();

      await press(user, 'Send…');

      expect({
        question: screen.getByText(
          'Send INV-1005 to casey@example.com? Once sent it cannot be edited, only cancelled and sent again under a new number.'
        ).tagName,
        buttons: buttons(),
        sent: vi.mocked(runInvoicingAction).mock.calls.length,
      }).toEqual({ question: 'P', buttons: ['Send it', 'Not yet'], sent: 0 });
    });

    it('sends nothing when the owner says not yet', async () => {
      const user = renderPanel();

      await press(user, 'Send…');
      await press(user, 'Not yet');

      expect({ buttons: buttons(), sent: vi.mocked(runInvoicingAction).mock.calls.length }).toEqual({
        buttons: ['Send…'],
        sent: 0,
      });
    });

    it('sends the invoice once the owner confirms', async () => {
      const user = renderPanel();

      await press(user, 'Send…');
      await press(user, 'Send it');

      expect(vi.mocked(runInvoicingAction).mock.calls[0]).toEqual([{ action: 'send', kind: 'invoice', id: ID }]);
    });

    it('sends an estimate as an estimate', async () => {
      const user = renderPanel({ collectionSlug: 'estimates' });

      await press(user, 'Send…');
      await press(user, 'Send it');

      expect(vi.mocked(runInvoicingAction).mock.calls[0]).toEqual([{ action: 'send', kind: 'estimate', id: ID }]);
    });

    it('says what happened, in the service’s words, and has the document drawn again', async () => {
      const user = renderPanel();

      await press(user, 'Send…');
      await press(user, 'Send it');

      expect({
        said: (await screen.findByText('INV-1005 was sent to casey@example.com.')).getAttribute('role'),
        refreshed: refresh.mock.calls.length,
      }).toEqual({ said: 'status', refreshed: 1 });
    });

    // A refusal can still have changed the document (sent, but the email failed), so it is drawn again too.
    it('says why not as an alert when the service refuses, and still has the document drawn again', async () => {
      vi.mocked(runInvoicingAction).mockResolvedValue({
        ok: false,
        message: 'Add your name in Site settings first: a document names you as the person to contact.',
      });
      const user = renderPanel();

      await press(user, 'Send…');
      await press(user, 'Send it');

      expect({
        said: (await screen.findByRole('alert')).textContent,
        refreshed: refresh.mock.calls.length,
      }).toEqual({
        said: 'Add your name in Site settings first: a document names you as the person to contact.',
        refreshed: 1,
      });
    });

    // What is sent is the saved draft, not what is on the screen.
    it('will not send while the form has changes that are not saved', () => {
      renderPanel({ modified: true });

      expect({
        disabled: screen.getByRole('button', { name: 'Send…' }).hasAttribute('disabled'),
        why: screen.getByText('Save your changes first: what is sent is the saved draft.').tagName,
      }).toEqual({ disabled: true, why: 'P' });
    });
  });

  describe('on a sent invoice', () => {
    it('offers to send it again, to record a payment and to cancel it', () => {
      renderPanel({ status: 'sent' });

      expect(buttons()).toEqual(['Send again…', 'Record a payment…', 'Cancel…']);
    });

    it('sends again to the address the invoice has, shown for the owner to correct', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Send again…');

      const address = screen.getByLabelText('Send to') as HTMLInputElement;

      await press(user, 'Send again');

      expect({ shown: address.value, sent: vi.mocked(runInvoicingAction).mock.calls[0] }).toEqual({
        shown: 'casey@example.com',
        sent: [{ action: 'send-again', kind: 'invoice', id: ID, email: 'casey@example.com' }],
      });
    });

    it('sends again to a corrected address', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Send again…');
      await user.clear(screen.getByLabelText('Send to'));
      await user.type(screen.getByLabelText('Send to'), 'casey@example.org');
      await press(user, 'Send again');

      expect(vi.mocked(runInvoicingAction).mock.calls[0]?.[0]).toMatchObject({ email: 'casey@example.org' });
    });

    // The date and how it came: a check, a bank transfer or cash. Today, in Wake Forest, unless the owner says.
    it('records a payment by check today unless told otherwise', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Record a payment…');
      await press(user, 'Record payment');

      expect(vi.mocked(runInvoicingAction).mock.calls[0]).toEqual([
        { action: 'record-payment', id: ID, method: 'check', day: '2026-11-22' },
      ]);
    });

    it('offers the three ways money arrives outside Stripe, and no other', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Record a payment…');

      expect(
        [...(screen.getByLabelText('How it came') as HTMLSelectElement).options].map(({ value, text }) => [value, text])
      ).toEqual([
        ['check', 'Check'],
        ['bank-transfer', 'Bank transfer'],
        ['cash', 'Cash'],
      ]);
    });

    it('records the method and the day the owner chooses', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Record a payment…');
      await user.selectOptions(screen.getByLabelText('How it came'), 'cash');
      await user.clear(screen.getByLabelText('Date it arrived'));
      await user.type(screen.getByLabelText('Date it arrived'), '2026-11-20');
      await press(user, 'Record payment');

      expect(vi.mocked(runInvoicingAction).mock.calls[0]?.[0]).toMatchObject({ method: 'cash', day: '2026-11-20' });
    });

    it('says what recording a payment does before it is done', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Record a payment…');

      expect(
        screen.getByText(
          'For money that arrived outside Stripe. It marks INV-1005 paid, stops its page asking for payment and emails the client a receipt.'
        ).tagName
      ).toBe('P');
    });

    it('asks before cancelling, and says what cancelling means', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Cancel…');

      expect({
        question: screen.getByText(
          'Cancel INV-1005? Its page will say it was cancelled, and its number is never used again. This cannot be undone.'
        ).tagName,
        buttons: buttons(),
        cancelled: vi.mocked(runInvoicingAction).mock.calls.length,
      }).toEqual({ question: 'P', buttons: ['Cancel it', 'Keep it'], cancelled: 0 });
    });

    it('cancels once the owner confirms', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Cancel…');
      await press(user, 'Cancel it');

      expect(vi.mocked(runInvoicingAction).mock.calls[0]).toEqual([{ action: 'cancel', kind: 'invoice', id: ID }]);
    });

    it('opens one thing at a time', async () => {
      const user = renderPanel({ status: 'sent' });

      await press(user, 'Send again…');
      await press(user, 'Not now');
      await press(user, 'Cancel…');

      expect({ address: screen.queryByLabelText('Send to'), buttons: buttons() }).toEqual({
        address: null,
        buttons: ['Cancel it', 'Keep it'],
      });
    });
  });

  // The server refuses by the same table (`InvoicingService`), so the owner is never offered what it will not do.
  describe('against the lifecycle', () => {
    const LABELS = new Map<OwnerAction, string>([
      ['send', 'Send…'],
      ['send-again', 'Send again…'],
      ['record-payment', 'Record a payment…'],
      ['invoice-from-estimate', 'Make an invoice from it'],
      ['cancel', 'Cancel…'],
      ['duplicate', 'Duplicate as a new draft'],
    ]);
    const offered = (): (string | null)[] => screen.queryAllByRole('button').map(({ textContent }) => textContent);

    it.each([
      ...INVOICE_STATUSES.map((status) => ['invoices', 'invoice', status] as const),
      ...ESTIMATE_STATUSES.map((status) => ['estimates', 'estimate', status] as const),
    ])('offers in %s exactly what the lifecycle opens to an %s that is %s', (collectionSlug, kind, status) => {
      renderPanel({ collectionSlug, status });

      expect(offered()).toEqual(actionsOpenTo(kind, status).map((action) => LABELS.get(action)));
    });

    it('offers nothing on a status that is no word of ours', () => {
      renderPanel({ status: 'archived' });

      expect(offered()).toEqual([]);
    });

    it('takes no payment on an estimate, whatever it says its status is', () => {
      renderPanel({ collectionSlug: 'estimates', status: 'paid' });

      expect({ buttons: offered(), words: screen.queryByText(/is paid/) }).toEqual({ buttons: [], words: null });
    });
  });

  // A paid invoice cannot be cancelled, and there is nothing left to do to it.
  it('says a paid invoice is paid, and offers nothing', () => {
    renderPanel({ status: 'paid' });

    expect({
      words: screen.getByText('INV-1005 is paid. There is nothing more to do here.').tagName,
      buttons: screen.queryAllByRole('button').length,
    }).toEqual({ words: 'P', buttons: 0 });
  });

  describe('on a cancelled document', () => {
    beforeEach(() => {
      vi.mocked(runInvoicingAction).mockResolvedValue({
        ok: true,
        message: 'INV-1012 is a new draft with the lines of INV-1005.',
        open: { collection: 'invoices', id: 'aaaaaaaaaaaaaaaaaaaaaaaa' },
      });
    });

    it('offers to duplicate it as a new draft, and nothing else', () => {
      renderPanel({ status: 'cancelled' });

      expect(buttons()).toEqual(['Duplicate as a new draft']);
    });

    it('duplicates it', async () => {
      const user = renderPanel({ status: 'cancelled' });

      await press(user, 'Duplicate as a new draft');

      expect(vi.mocked(runInvoicingAction).mock.calls[0]).toEqual([{ action: 'duplicate', kind: 'invoice', id: ID }]);
    });

    it('opens the new draft', async () => {
      const user = renderPanel({ status: 'cancelled' });

      await press(user, 'Duplicate as a new draft');

      await waitFor(() => expect(push.mock.calls).toEqual([['/admin/collections/invoices/aaaaaaaaaaaaaaaaaaaaaaaa']]));
    });
  });

  describe('on a sent estimate', () => {
    it('offers to send it again, to make an invoice from it and to cancel it, and takes no payment', () => {
      renderPanel({ collectionSlug: 'estimates', status: 'sent' });

      expect(buttons()).toEqual(['Send again…', 'Make an invoice from it', 'Cancel…']);
    });

    it('makes a draft invoice from it and opens that', async () => {
      vi.mocked(runInvoicingAction).mockResolvedValue({
        ok: true,
        message: 'INV-1012 is a new draft made from EST-1002. Edit its lines, then send it.',
        open: { collection: 'invoices', id: 'bbbbbbbbbbbbbbbbbbbbbbbb' },
      });
      const user = renderPanel({ collectionSlug: 'estimates', status: 'sent' });

      await press(user, 'Make an invoice from it');

      await waitFor(() =>
        expect({ asked: vi.mocked(runInvoicingAction).mock.calls[0], opened: push.mock.calls }).toEqual({
          asked: [{ action: 'invoice-from-estimate', id: ID }],
          opened: [['/admin/collections/invoices/bbbbbbbbbbbbbbbbbbbbbbbb']],
        })
      );
    });

    it('cancels it as an estimate', async () => {
      const user = renderPanel({ collectionSlug: 'estimates', status: 'sent' });

      await press(user, 'Cancel…');
      await press(user, 'Cancel it');

      expect(vi.mocked(runInvoicingAction).mock.calls[0]).toEqual([{ action: 'cancel', kind: 'estimate', id: ID }]);
    });
  });

  it('holds every button while an action is under way', async () => {
    vi.mocked(runInvoicingAction).mockReturnValue(new Promise(() => undefined));
    const user = renderPanel({ status: 'cancelled' });

    await press(user, 'Duplicate as a new draft');

    expect(screen.getByRole('button', { name: 'Duplicate as a new draft' }).hasAttribute('disabled')).toBe(true);
  });
});
