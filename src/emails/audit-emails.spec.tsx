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
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified />, { plainText: true });

    expect(Object.values(REQUEST).every((value) => text.includes(value))).toBe(true);
  });

  it('says when an optional field was left empty', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} phone={null} message={null} captchaVerified />, {
      plainText: true,
    });

    expect(text.match(/not given/g)).toHaveLength(2);
  });

  it('warns when the captcha was not verified, and that the requester was not emailed', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified={false} />, { plainText: true });

    expect(text).toContain(
      'Captcha not verified: this request came in without the Turnstile check (JavaScript was off, or a script left it out). The requester was not emailed. Check the details before replying.'
    );
  });

  it('carries no warning for a verified request', async () => {
    const text = await render(<AuditOwnerEmail {...REQUEST} captchaVerified />, { plainText: true });

    expect(text).not.toContain('Captcha not verified');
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
