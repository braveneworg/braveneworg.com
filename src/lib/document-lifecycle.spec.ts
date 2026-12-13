/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { actionsOpenTo, allows, OWNER_ACTIONS } from './document-lifecycle';
import { ESTIMATE_STATUSES, INVOICE_STATUSES } from './invoicing';

describe('actionsOpenTo', () => {
  it.each([
    ['invoice', 'draft', ['send']],
    ['invoice', 'sent', ['send-again', 'record-payment', 'cancel']],
    ['invoice', 'paid', []],
    ['invoice', 'cancelled', ['duplicate']],
    ['estimate', 'draft', ['send']],
    ['estimate', 'sent', ['send-again', 'invoice-from-estimate', 'cancel']],
    ['estimate', 'cancelled', ['duplicate']],
  ] as const)('opens to a %s that is %s exactly %j', (kind, status, actions) => {
    expect(actionsOpenTo(kind, status)).toEqual(actions);
  });

  // The admin's form has no status until the draft is stored, and `statusName` reads the same way.
  it.each([null, undefined, ''])('reads a document with the status %j as a draft', (status) => {
    expect(actionsOpenTo('invoice', status)).toEqual(['send']);
  });

  it('opens nothing to an estimate that claims to be paid: an estimate is never payable', () => {
    expect(actionsOpenTo('estimate', 'paid')).toEqual([]);
  });

  it('opens nothing to a status that is no word of ours', () => {
    expect(actionsOpenTo('invoice', 'archived')).toEqual([]);
  });

  // A name a document inherits is not a status: `constructor` is on every object.
  it('opens nothing to a status that only names something every object has', () => {
    expect(actionsOpenTo('invoice', 'constructor')).toEqual([]);
  });
});

describe('the lifecycle as a whole', () => {
  it('has a place for every action the owner can take', () => {
    const reachable = new Set([
      ...INVOICE_STATUSES.flatMap((status) => actionsOpenTo('invoice', status)),
      ...ESTIMATE_STATUSES.flatMap((status) => actionsOpenTo('estimate', status)),
    ]);

    expect([...reachable].toSorted()).toEqual([...OWNER_ACTIONS].toSorted());
  });

  it('never takes a payment on an estimate', () => {
    expect(ESTIMATE_STATUSES.filter((status) => allows('estimate', status, 'record-payment'))).toEqual([]);
  });

  it('never changes a paid invoice', () => {
    expect(OWNER_ACTIONS.filter((action) => allows('invoice', 'paid', action))).toEqual([]);
  });
});

describe('allows', () => {
  it('says yes to an action the status opens', () => {
    expect(allows('invoice', 'sent', 'cancel')).toBe(true);
  });

  it('says no to one it does not', () => {
    expect(allows('invoice', 'draft', 'cancel')).toBe(false);
  });
});
