/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { LEGAL_UPDATED, privacyPolicy, termsOfService } from './legal';
import type { LexicalContent } from './lexical';
import { siteSettingsSeed } from './site-settings';

interface LexicalNode {
  type: string;
  text?: string;
  tag?: string;
  fields?: { url?: string };
  children?: LexicalNode[];
}

const nodesOf = (content: LexicalContent): LexicalNode[] => {
  const walk = (node: LexicalNode): LexicalNode[] => [node, ...(node.children ?? []).flatMap(walk)];

  return (content.root.children as LexicalNode[]).flatMap(walk);
};

/** The document as a reader meets it: each block's runs joined, one block per line. */
const textOf = (content: LexicalContent): string =>
  (content.root.children as LexicalNode[])
    .map((block) =>
      nodesOf({ root: { ...content.root, children: [block] } } as LexicalContent)
        .map(({ text }) => text ?? '')
        .join('')
    )
    .join('\n');

const sectionsOf = (content: LexicalContent): string[] =>
  (content.root.children as LexicalNode[])
    .filter(({ type, tag }) => type === 'heading' && tag === 'h2')
    .map((heading) => (heading.children ?? []).map(({ text }) => text ?? '').join(''));

const linksOf = (content: LexicalContent): (string | undefined)[] =>
  nodesOf(content)
    .filter(({ type }) => type === 'link')
    .map(({ fields }) => fields?.url);

const DOCUMENTS = [
  { name: 'the privacy policy', content: privacyPolicy },
  { name: 'the terms of service', content: termsOfService },
];

describe.each(DOCUMENTS)('$name', ({ content }) => {
  const text = textOf(content);

  it('opens with the day it was last updated', () => {
    expect(text.split('\n')[0]).toBe(`Last updated: ${LEGAL_UPDATED}`);
  });

  it('names the business by its legal name in the paragraph after the date', () => {
    expect(text.split('\n')[1]).toContain('Brave New Org, LLC');
  });

  it('closes with the business’s legal name, email and phone', () => {
    const closing = text.split('\n').at(-1) ?? '';

    expect(
      ['Brave New Org, LLC', siteSettingsSeed.email, siteSettingsSeed.phone].map((value) =>
        closing.includes(String(value))
      )
    ).toEqual([true, true, true]);
  });

  it('holds no placeholder', () => {
    expect(text).not.toMatch(/being written|TODO|\[.*\]/i);
  });
});

describe('the privacy policy', () => {
  const text = textOf(privacyPolicy);

  it('covers what a privacy policy covers, in this order', () => {
    expect(sectionsOf(privacyPolicy)).toEqual([
      'Information we collect',
      'How we use your information',
      'How we share your information',
      'Cookies and similar technologies',
      'How long we keep your information',
      'How we protect your information',
      'Your choices and rights',
      "Children's privacy",
      'Links to other websites',
      'Visitors from outside the United States',
      'Changes to this policy',
      'Contact us',
    ]);
  });

  // Every outside service the site hands a visitor's information to: the
  // host, the database, the email sender, the payment processor, the captcha,
  // the analytics a visitor may allow, the error reports and the log store.
  it('names every service provider the site sends personal information to', () => {
    expect(
      ['Vercel', 'MongoDB', 'Resend', 'Stripe', 'Cloudflare', 'Google', 'Sentry', 'Axiom'].filter(
        (name) => !text.includes(name)
      )
    ).toEqual([]);
  });

  // Vercel's log drain sends every line to Axiom (`docs/axiom-setup.md`), and
  // a failure's line can hold what the visitor gave: `request-promo-code.ts`
  // logs the email, `send-contact-message.ts` the message.
  it('says the logs go to Axiom, what a failure’s line may hold, and for how long', () => {
    expect(text).toContain(
      'We may send these logs to Axiom, a service that stores them so that we can search them and be told when something fails.'
    );
    expect(text).toContain(
      'such as the email address you gave to ask for a promo code or a message to us that could not be delivered.'
    );
    expect(text).toContain('Axiom keeps the logs for 30 days.');
  });

  // The tag loads only after a yes (`GoogleAnalytics`), and the policy has to say so.
  it('says Google Analytics runs only for a visitor who allows it', () => {
    expect(text).toContain(
      'If you choose "No thanks", or do not answer, Google Analytics is not loaded and none of this is collected.'
    );
  });

  // The key events (`KEY_EVENTS`): four presses, five sent forms and the
  // audit fee. An event carries its name, and the payment its amount.
  it('says which presses, sent forms and payments Google Analytics records, and that nothing typed goes with them', () => {
    expect(text).toContain(
      'It also records when you press a link to call us, to email us, or to open our audit or quote page, when a form you send us is accepted, and when an audit is paid for, with the amount paid. We do not send Google Analytics anything you type into a form.'
    );
  });

  // `DATA_COLLECTION` and `scrubEvent` (`src/lib/sentry.ts`) are what make this true.
  it('says an error report carries nothing typed, no cookie and no name or email', () => {
    expect(text).toContain(
      'We do not send Sentry anything you type into a form, your cookies, or your name or email address.'
    );
  });

  // `maskAllText`, `maskAllInputs`, `blockAllMedia` and `isTokenPage` (`browser-sentry.ts`).
  it('says a replay hides every word, field and image and records nothing on a page with a private link', () => {
    expect(text).toContain(
      'in which every word, form field and image is hidden, and which records nothing on the page of an invoice, an estimate or an audit payment.'
    );
  });

  it('says Sentry sets no cookie and what it keeps in session storage', () => {
    expect(text).toContain(
      "Sentry sets no cookie; while a page is open, it keeps a note in your browser's session storage"
    );
  });

  it('names the cookies Google Analytics sets and how long they last', () => {
    expect(text).toMatch(/"_ga" and one whose name begins with "_ga_", which last up to two years/);
  });

  // The footer's "Cookie settings" opens the question again; a no switches the tag off and removes its cookies.
  it('says how to withdraw permission and what happens then', () => {
    expect(text).toMatch(
      /"Cookie settings" link at the bottom of any page\. If you withdraw your permission, we switch Google Analytics off and delete its cookies/
    );
  });

  // Advertising storage stays denied whatever a visitor answers (`GOOGLE_TAG_BOOTSTRAP`).
  it('says no cookie is used for advertising', () => {
    expect(text).toContain('We do not use cookies for advertising.');
  });

  it('says the business does not sell personal information', () => {
    expect(text).toContain('We do not sell your personal information');
  });

  // The waitlist form stores what it collects (`WaitlistEntries`), so the
  // policy names both fields, where they are kept and for how long.
  it('says a waitlist entry is an email address and, if given, a phone number', () => {
    expect(text).toContain(
      'Waitlist entries. When audits are full and you join the waitlist, we collect your email address and, if you provide it, your phone number.'
    );
  });

  // The quote form stores what it collects (`QuoteRequests`) with where the
  // visitor came from, so the policy names every field, where a request is
  // kept and for how long.
  it('says what a quote request holds, the phone and the existing website only if given', () => {
    expect(text).toContain(
      'Quote requests. When you request a quote, we collect your first and last name, your email address and what you tell us you want, and, if you provide them, your phone number and the address of your existing website.'
    );
  });

  it('says a quote request records how the visitor found the site, as an audit request does', () => {
    expect(text).toContain(
      'How you found us. When you submit an audit request or a quote request, we record the page that referred you to the Site and any campaign tags (UTM parameters) in the link you followed.'
    );
  });

  it('says how long a quote request is kept', () => {
    expect(text).toContain(
      'We keep quote requests for as long as we need them to respond, to do any work that follows, and for our records.'
    );
  });

  it('says waitlist entries are stored, where, and for how long', () => {
    expect([
      text.includes(
        'hosts the database where audit requests, quote requests, waitlist entries, estimates and invoices are stored.'
      ),
      text.includes(
        'We keep waitlist entries for as long as we need them to contact you about an audit and for our records.'
      ),
    ]).toEqual([true, true]);
  });

  it('says a waitlist entry is used to follow up', () => {
    expect(text).toContain(
      'follow up with you about a request you made, a promo code you asked for or a waitlist you joined;'
    );
  });

  // An estimate or an invoice is stored (`Estimates`, `Invoices`) and has a page that only the emailed link
  // opens, so the policy says what one holds, who can open its page and how long it is kept. The time spent is the
  // owner's own record of their work and is not information about the client.
  it('says what an estimate or an invoice holds', () => {
    expect(text).toContain(
      'Estimates and invoices. When we send you an estimate or an invoice, we keep the name and the email address it is addressed to, what it lists, what it comes to and when it was sent. For an invoice we also keep any promo code used on it, and when and how it was paid.'
    );
  });

  it('says who can open the page of an estimate or an invoice', () => {
    expect(text).toContain(
      'Each has a page of its own on the Site, which opens only from the link in the email we send you: anyone you pass that link to can open it too. We ask search engines not to list these pages.'
    );
  });

  it('says how long estimates and invoices are kept', () => {
    expect(text).toContain(
      'We keep estimates and invoices, and the record of how an invoice was paid, for as long as our business, tax and accounting records require.'
    );
  });

  it('says an invoice paid online is paid through Stripe, as an audit fee is', () => {
    expect(text).toContain('Audit fees, and invoices you pay online, are paid through Stripe, our payment processor.');
  });

  it('says Stripe and Cloudflare may set cookies where an invoice is paid, as where an audit is', () => {
    expect(text).toContain('when you pay for an audit or an invoice or submit a form');
  });

  it('says card details go to Stripe and never to the business', () => {
    expect(text).toContain('We never see or store your full card number');
  });

  it('links the terms and each provider’s own privacy policy', () => {
    expect(linksOf(privacyPolicy)).toEqual([
      '/terms',
      'https://stripe.com/privacy',
      'https://www.cloudflare.com/privacypolicy/',
      'https://resend.com/legal/privacy-policy',
      'https://vercel.com/legal/privacy-notice',
      'https://policies.google.com/privacy',
      'https://sentry.io/privacy/',
      'https://axiom.co/docs/legal/privacy',
      'https://www.mongodb.com/legal/privacy/privacy-policy',
      `mailto:${siteSettingsSeed.email}`,
    ]);
  });
});

describe('the terms of service', () => {
  const text = textOf(termsOfService);

  it('covers what terms of service cover, in this order', () => {
    expect(sectionsOf(termsOfService)).toEqual([
      'Agreement to these terms',
      'Who we are',
      'Using this website',
      'Website audits',
      'Promo codes',
      'Website projects and Care Plans',
      'Prices',
      'Intellectual property',
      'What you send us',
      'No professional advice and no guaranteed results',
      'Third-party services and links',
      'Disclaimer of warranties',
      'Limitation of liability',
      'Indemnification',
      'Governing law and venue',
      'Changes to these terms',
      'General',
      'Contact us',
    ]);
  });

  it('is governed by the law of the state the business is in', () => {
    expect(text).toContain('governed by the laws of the State of North Carolina');
  });

  it('leaves project work to the signed proposal', () => {
    expect(text).toContain('the signed proposal or agreement controls');
  });

  // The six prices are settings the owner changes in the admin; the terms
  // point at the price shown at checkout and state none of them.
  it('states no price', () => {
    expect(text).not.toMatch(/\$\d/);
  });

  it('links the privacy policy', () => {
    expect(linksOf(termsOfService)).toEqual(['/privacy', `mailto:${siteSettingsSeed.email}`]);
  });
});
