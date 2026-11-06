// @vitest-environment node
// react-email renders through Node streams, which happy-dom does not provide.
import { render } from '@react-email/components';

import { AuditConfirmationEmail } from './audit-confirmation';
import { AuditOwnerEmail } from './audit-owner';

const REQUEST = {
  businessName: 'North Carolina Pro Services',
  websiteUrl: 'https://ncpsweb.com',
  contactName: 'Pat Owner',
  email: 'pat@example.com',
  phone: '(919) 555-0100',
  message: 'The site is slow on my phone.',
};

describe('AuditOwnerEmail', () => {
  it('lists every field the requester sent', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} />, { plainText: true });

    expect(Object.values(REQUEST).every((value) => text.includes(value))).toBe(true);
  });

  it('says when an optional field was left empty', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} phone={null} message={null} />, { plainText: true });

    expect(text.match(/not given/g)).toHaveLength(2);
  });
});

describe('AuditConfirmationEmail', () => {
  it('greets the requester and makes the business-plan promise', async () => {
    const text = await render(<AuditConfirmationEmail {...REQUEST} />, { plainText: true });

    expect([
      text.includes('Hi Pat Owner'),
      text.includes('a recorded video of https://ncpsweb.com within 2 business days'),
    ]).toEqual([true, true]);
  });
});
