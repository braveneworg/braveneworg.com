/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render } from '@react-email/components';

import { QuoteOwnerEmail } from './quote-owner';

const REQUEST = {
  firstName: 'Pat',
  lastName: 'Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  website: 'https://ncpsweb.com',
  message: 'A booking page for my salon, with online payments.',
};

describe('QuoteOwnerEmail', () => {
  it('lists every field the requester sent', async () => {
    const text = await render(<QuoteOwnerEmail {...REQUEST} />, { plainText: true });

    expect(Object.values(REQUEST).filter((value) => !text.includes(value))).toEqual([]);
  });

  it('gives the name as one, first then last', async () => {
    const text = await render(<QuoteOwnerEmail {...REQUEST} />, { plainText: true });

    expect(text).toContain('Pat Owner');
  });

  it('says when the phone and the existing website were left empty', async () => {
    const text = await render(<QuoteOwnerEmail {...REQUEST} phone={null} website={undefined} />, { plainText: true });

    expect(text.match(/not given/g)).toHaveLength(2);
  });

  // A request can run to 1,500 words; the paragraphs the requester typed are kept apart.
  it('keeps the line breaks of what the requester wrote', async () => {
    const html = await render(<QuoteOwnerEmail {...REQUEST} message={'A new site.\n\nAnd a logo.'} />);

    expect(html).toContain('white-space:pre-wrap');
  });

  // The site sends the requester nothing, so the next move is the owner's, and the email says where the record is.
  it('tells the owner to reply and where the request is kept', async () => {
    const text = await render(<QuoteOwnerEmail {...REQUEST} />, { plainText: true });

    expect(text.replace(/\s+/g, ' ')).toContain(
      'They were sent nothing: reply to this email to answer Pat directly. The request is in the admin under Quote requests.'
    );
  });

  it('wears the branded shell', async () => {
    expect(await render(<QuoteOwnerEmail {...REQUEST} />)).toContain('alt="Brave New Org, LLC"');
  });
});
