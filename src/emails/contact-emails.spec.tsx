/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render } from '@react-email/components';

import { ContactOwnerEmail } from './contact-owner';

const MESSAGE = {
  name: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'Can you take on a site rebuild this winter?',
};

describe('ContactOwnerEmail', () => {
  it('lists every field the requester sent', async () => {
    const text = await render(<ContactOwnerEmail {...MESSAGE} />, { plainText: true });

    expect(Object.values(MESSAGE).every((value) => text.includes(value))).toBe(true);
  });

  it('says when the phone was left empty', async () => {
    const text = await render(<ContactOwnerEmail {...MESSAGE} phone={undefined} />, { plainText: true });

    expect(text).toContain('not given');
  });

  // Nothing is stored, so the email has to say that this is the only copy.
  it('tells the owner the email is the only copy', async () => {
    const text = await render(<ContactOwnerEmail {...MESSAGE} />, { plainText: true });

    expect(text).toContain('This email is the only copy: nothing is kept in the admin.');
  });

  it('wears the branded shell', async () => {
    expect(await render(<ContactOwnerEmail {...MESSAGE} />)).toContain('alt="Brave New Org, LLC"');
  });
});
