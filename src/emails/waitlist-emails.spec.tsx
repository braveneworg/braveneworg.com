/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render } from '@react-email/components';

import { WaitlistOwnerEmail } from './waitlist-owner';

const ENTRY = { email: 'pat@example.com', phone: '(919) 555-0100' };

describe('WaitlistOwnerEmail', () => {
  const email = (props: object = {}): Promise<string> =>
    render(<WaitlistOwnerEmail {...ENTRY} repeat={false} {...props} />, { plainText: true });

  it('tells the owner who asked to hear when a slot opens', async () => {
    expect(await email()).toContain('pat@example.com asked to hear when an audit slot opens.');
  });

  it('gives the phone number when one was left', async () => {
    expect(await email()).toContain('Phone: (919) 555-0100');
  });

  it('says when no phone number was left', async () => {
    expect(await email({ phone: null })).toContain('Phone: not given');
  });

  // Decision: the visitor is sent nothing, and reopening is by hand. The
  // email says both, so the owner knows the next move is theirs.
  it('says the visitor was sent nothing and where the entry is kept', async () => {
    expect(await email()).toContain(
      'They were sent nothing: reply to this email to reach them when a slot opens. The entry is in the admin under Waitlist entries; set it to Contacted once you have.'
    );
  });

  it('says nothing about a repeat for a new address', async () => {
    expect(await email()).not.toContain('already waiting');
  });

  it('says when the address was already waiting, so the owner does not look for a second entry', async () => {
    expect(await email({ repeat: true })).toContain(
      'This address was already waiting. Its entry was updated; no second one was added.'
    );
  });

  it('wears the branded shell', async () => {
    const html = await render(<WaitlistOwnerEmail {...ENTRY} repeat={false} />);

    expect(html.includes('alt="Brave New Org, LLC"')).toBe(true);
  });
});
