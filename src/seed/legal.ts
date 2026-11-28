/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { bold, bulletList, heading, type LexicalContent, link, paragraph, richText } from './lexical';
import { siteSettingsSeed } from './site-settings';

// The privacy policy and the terms of service, as the rich text the Privacy
// and Terms pages hold. They are documents in Payload like any other page:
// the owner edits them at /admin, and an edit made there is mirrored back
// here so a re-seed never undoes it.
//
// The privacy policy describes what this codebase does with a visitor's
// information, and it has to stay true to it. When a form gains a field, a
// lead starts being stored, or a provider is added or dropped, change the
// policy in the same pull request. What it rests on today:
//
// - the audit form is stored (`AuditRequests`), with the UTM tags and the
//   referrer; the contact form and the promo code request are email only;
// - a quote request is stored (`QuoteRequests`), with the UTM tags and the
//   referrer: first and last name, email, what the visitor wants, and an
//   optional phone number and existing website. The owner is emailed at the
//   public email; the requester is sent nothing;
// - a waitlist entry is stored (`WaitlistEntries`): an email address and an
//   optional phone number, and nothing else. The owner is emailed; the
//   visitor is sent nothing;
// - the visitor's IP keys the in-memory rate limiter and goes to Turnstile,
//   and is never stored (`src/lib/client-ip.ts`);
// - an estimate and an invoice are stored (`Estimates`, `Invoices`): the
//   client's name and email as the owner typed them, the line items, the
//   dates, and for an invoice the promo code it took and its payment. Each
//   has a page only the token in the emailed link opens, out of the sitemap
//   and `noindex`. The client is emailed the document, and a receipt when
//   an invoice is paid. The time spent on a line is the owner's own record
//   and is never shown to anyone;
// - Stripe takes the card, for an audit and for an invoice alike; the
//   webhook writes ids, the amount and the date;
// - the site sets no cookie for a visitor: the only two are the admin's
//   (the login challenge pass and draft mode);
// - Vercel Analytics loads only when the owner turns it on, hence "may";
// - Google Analytics loads only when the owner has set a measurement ID
//   (hence "may ask") and the visitor has pressed "Allow" in the banner
//   (`GoogleAnalytics`). Its cookies are `_ga` and `_ga_<id>`, two years by
//   Google's default. The answer is kept in the browser's local storage
//   (`analytics-consent.ts`), and the footer's "Cookie settings" asks again;
//   a no switches the tag off and deletes its cookies. With the tag on the
//   page the site also sends it the key events (`KEY_EVENTS`,
//   `src/lib/key-events.ts`): a press on a phone, email, audit or quote
//   link, a lead form the server accepted, and the audit fee once paid. An
//   event is its name, and for the payment the amount; nothing a visitor
//   typed goes with one;
// - Sentry receives error reports only when the owner has set a DSN (hence
//   "may"): from the server, for an error thrown or logged with
//   `logger.error` (its message and Error only) or by Payload; from the browser, for an uncaught error or one an
//   error boundary caught, with a replay of the moments before it. What a
//   report may hold is `DATA_COLLECTION` and `scrubEvent`
//   (`src/lib/sentry.ts`): the user agent and no other header, no cookie,
//   body, query string, user or local variable, and every token in an
//   address hidden. No session, trace, log or metric is sent. A replay
//   masks every word, field and image, starts on no page whose address
//   holds a token and blocks every link to one, and keeps its session in
//   the browser's session storage (`browser-sentry.ts`). "We have set Sentry
//   not to store it" is the project's "Prevent Storing of IP Addresses"
//   setting (the owner's Sentry setup notes, kept outside the repository);
// - Axiom receives the server logs once the owner has connected Vercel's log
//   drain (hence "may"; `docs/axiom-setup.md`): Vercel's request lines, with
//   the IP address and the page, and the site's own lines from
//   `src/lib/logger.ts`. A failure's line can hold what the visitor gave:
//   the email in `request-promo-code.ts`, the message in
//   `send-contact-message.ts`. The Personal plan keeps data 30 days.
//
// The terms state no price: an audit costs what the checkout shows, and a
// project costs what its proposal says.

/** The day both documents were last changed. Move it with any change to their substance. */
export const LEGAL_UPDATED = 'November 27, 2026';

const { email, phone, locality, region } = siteSettingsSeed;

const updated = paragraph(`Last updated: ${LEGAL_UPDATED}`);

/** How to reach the business, closing both documents. */
const contactLine = paragraph(
  `Brave New Org, LLC, ${locality}, ${region}. Email: `,
  link(`${email}`, `mailto:${email}`),
  `. Phone: ${phone}.`
);

export const privacyPolicy: LexicalContent = richText(
  updated,
  paragraph(
    'This Privacy Policy explains how Brave New Org, LLC ("we", "us" or "our") collects, uses, shares and protects personal information when you visit braveneworg.com (the "Site"), request a website audit, contact us, or otherwise do business with us. Your use of the Site is also governed by our ',
    link('Terms of Service', '/terms'),
    '. If you do not agree with this policy, please do not use the Site.'
  ),

  heading('h2', 'Information we collect'),
  heading('h3', 'Information you give us'),
  bulletList(
    [
      bold('Audit requests. '),
      'When you request a website audit, we collect your business name, your website address, your name and your email address, and, if you provide them, your phone number, a message and a promo code.',
    ],
    [
      bold('Quote requests. '),
      'When you request a quote, we collect your first and last name, your email address and what you tell us you want, and, if you provide them, your phone number and the address of your existing website.',
    ],
    [
      bold('Contact messages. '),
      'When you use the contact form, we collect your name, your email address and your message, and, if you provide it, your phone number.',
    ],
    [bold('Promo code requests. '), 'When you ask us for a promo code, we collect your email address.'],
    [
      bold('Waitlist entries. '),
      'When audits are full and you join the waitlist, we collect your email address and, if you provide it, your phone number.',
    ],
    [
      bold('Estimates and invoices. '),
      'When we send you an estimate or an invoice, we keep the name and the email address it is addressed to, what it lists, what it comes to and when it was sent. For an invoice we also keep any promo code used on it, and when and how it was paid. Each has a page of its own on the Site, which opens only from the link in the email we send you: anyone you pass that link to can open it too. We ask search engines not to list these pages.',
    ],
    [
      bold('Payments. '),
      'Audit fees, and invoices you pay online, are paid through Stripe, our payment processor. Stripe collects your card details and billing information directly. We never see or store your full card number. We receive confirmation that you paid, the amount, the date, and the reference numbers Stripe assigns to the payment.',
    ],
    [
      bold('Client work. '),
      'If you hire us, we collect the information we need to do the work, such as your business details, your content, and access to the accounts you ask us to work in. We handle that information under your proposal or agreement with us.',
    ],
    [
      bold('Other communications. '),
      'If you email or call us, we receive whatever you choose to tell us, along with your email address or phone number.',
    ]
  ),
  paragraph(
    'Please do not send us sensitive personal information, such as Social Security numbers, financial account numbers or health information, through the forms on the Site.'
  ),
  heading('h3', 'Information collected automatically'),
  bulletList(
    [
      bold('Log and device information. '),
      'Like most websites, the Site is served by a hosting provider that records standard log data, such as your IP address, browser type, the pages you request, and the date and time of each request. We may send these logs to Axiom, a service that stores them so that we can search them and be told when something fails. When something on the Site fails, the log of that failure may also hold what it concerned, such as the email address you gave to ask for a promo code or a message to us that could not be delivered. Axiom keeps the logs for 30 days. When you submit a form, we use your IP address at that moment to limit repeated submissions and to confirm the submission comes from a person. We do not keep it with your request.',
    ],
    [
      bold('How you found us. '),
      'When you submit an audit request or a quote request, we record the page that referred you to the Site and any campaign tags (UTM parameters) in the link you followed.',
    ],
    [
      bold('Usage statistics. '),
      'We may use privacy-focused analytics from our hosting provider to see aggregate statistics, such as which pages are visited and how visitors arrive. These analytics do not use cookies and do not identify individual visitors.',
    ],
    [
      bold('Google Analytics, if you allow it. '),
      'We may ask whether we may use Google Analytics to count visits to the Site. If you choose "Allow", Google Analytics sets cookies in your browser that tell one visitor from another and one visit from the next, and it records the pages you view, how you arrived, and general information about your device, your browser and the area you are browsing from. It also records when you press a link to call us, to email us, or to open our audit or quote page, when a form you send us is accepted, and when an audit is paid for, with the amount paid. We do not send Google Analytics anything you type into a form. If you choose "No thanks", or do not answer, Google Analytics is not loaded and none of this is collected.',
    ],
    [
      bold('Error reports. '),
      'When something on the Site fails, we may send a report of the error to Sentry, the service we use to find and fix problems. A report holds the error, the address of the page with any private link in it removed, your browser and its version, your operating system, and the steps the page took just before the error. When the error happens in your browser, the report may include a replay of the moments before it: a recording of what changed on the page, in which every word, form field and image is hidden, and which records nothing on the page of an invoice, an estimate or an audit payment. We do not send Sentry anything you type into a form, your cookies, or your name or email address. Your browser sends its report to Sentry directly, so Sentry receives your IP address; we have set Sentry not to store it.',
    ]
  ),

  heading('h2', 'How we use your information'),
  paragraph('We use the information we collect to:'),
  bulletList(
    ['respond to your requests and messages;'],
    ['prepare and deliver the website audit you asked for;'],
    ['process payments and send confirmations;'],
    ['provide website design, development and care services to our clients;'],
    ['follow up with you about a request you made, a promo code you asked for or a waitlist you joined;'],
    ['protect the Site and our business from spam, fraud and abuse;'],
    ['find and fix errors on the Site;'],
    ['understand how the Site is used and improve it; and'],
    ['keep business records, meet our legal obligations and enforce our agreements.']
  ),

  heading('h2', 'How we share your information'),
  paragraph(
    'We do not sell your personal information, and we do not share it with third parties for their own advertising or marketing.'
  ),
  paragraph(
    'We share personal information with the service providers that help us run the Site and our business, and only as needed for them to do so:'
  ),
  bulletList(
    [bold('Stripe'), ' processes payments. ', link('Stripe privacy policy', 'https://stripe.com/privacy'), '.'],
    [
      bold('Cloudflare'),
      ' provides Turnstile, which checks that a form is being submitted by a person and not a bot. ',
      link('Cloudflare privacy policy', 'https://www.cloudflare.com/privacypolicy/'),
      '.',
    ],
    [
      bold('Resend'),
      ' delivers the emails the Site sends, including your messages to us and our confirmations to you. ',
      link('Resend privacy policy', 'https://resend.com/legal/privacy-policy'),
      '.',
    ],
    [
      bold('Vercel'),
      ' hosts the Site and provides the analytics described above. ',
      link('Vercel privacy notice', 'https://vercel.com/legal/privacy-notice'),
      '.',
    ],
    [
      bold('Google'),
      ' provides Google Analytics, which runs only if you allow it. ',
      link('Google privacy policy', 'https://policies.google.com/privacy'),
      '.',
    ],
    [
      bold('Sentry'),
      ' receives the error reports described above. ',
      link('Sentry privacy policy', 'https://sentry.io/privacy/'),
      '.',
    ],
    [
      bold('Axiom'),
      " stores the Site's server logs described above. ",
      link('Axiom privacy policy', 'https://axiom.co/docs/legal/privacy'),
      '.',
    ],
    [
      bold('MongoDB'),
      ' hosts the database where audit requests, quote requests, waitlist entries, estimates and invoices are stored. ',
      link('MongoDB privacy policy', 'https://www.mongodb.com/legal/privacy/privacy-policy'),
      '.',
    ]
  ),
  paragraph('We may also disclose personal information:'),
  bulletList(
    ['to our professional advisers, such as accountants and attorneys, when they need it to advise us;'],
    [
      'when we believe in good faith that the law, a court order or another legal process requires it, or that disclosure is needed to protect our rights, your safety or the safety of others;',
    ],
    [
      'in connection with a merger, sale or other transfer of all or part of our business, in which case your information may be transferred to the new owner, subject to this policy; and',
    ],
    ['with your consent or at your direction.']
  ),

  heading('h2', 'Cookies and similar technologies'),
  paragraph(
    'We do not use cookies for advertising. Google Analytics sets cookies only if you allow it, as described above: "_ga" and one whose name begins with "_ga_", which last up to two years. Your answer is remembered in your browser\'s local storage, not in a cookie, so that we do not ask again on every page. If we have asked, you can change your answer at any time with the "Cookie settings" link at the bottom of any page. If you withdraw your permission, we switch Google Analytics off and delete its cookies. Sentry sets no cookie; while a page is open, it keeps a note in your browser\'s session storage so that the replay of an error belongs to one visit, and the note is gone when you close the tab.'
  ),
  paragraph(
    'Stripe and Cloudflare may set cookies or use similar technologies that are necessary for payment security, fraud prevention and telling people from bots when you pay for an audit or an invoice or submit a form. You can block or delete cookies in your browser settings, but payment and some forms may not work without them.'
  ),
  paragraph(
    'The Site does not respond to "Do Not Track" browser signals. It does not need one to leave you uncounted: Google Analytics runs only if you allow it, and we do not track you across other websites.'
  ),

  heading('h2', 'How long we keep your information'),
  paragraph(
    'We keep audit requests and the payment records that go with them for as long as we need them to deliver the audit, to do any work that follows, and to maintain our business, tax and accounting records. We keep quote requests for as long as we need them to respond, to do any work that follows, and for our records. We keep waitlist entries for as long as we need them to contact you about an audit and for our records. We keep estimates and invoices, and the record of how an invoice was paid, for as long as our business, tax and accounting records require. Contact messages and promo code requests reach us as email. We keep them in our mailbox for as long as we need them to respond and for our records; the Site does not store a separate copy. Server logs are kept by our hosting provider according to its own retention schedule and by Axiom for 30 days, and error reports are kept by Sentry according to its own.'
  ),
  paragraph(
    'You may ask us to delete your information at any time, as described below. Information we delete may remain in backup copies for a limited time afterward.'
  ),

  heading('h2', 'How we protect your information'),
  paragraph(
    'We use reasonable administrative, technical and physical safeguards to protect personal information. The Site is served over an encrypted connection, access to stored information is limited to the people who need it, and our service providers maintain their own security programs. No method of transmission or storage is completely secure, however, and we cannot guarantee absolute security. If we learn of a breach that affects your personal information, we will notify you as the law requires.'
  ),

  heading('h2', 'Your choices and rights'),
  paragraph(
    `You may ask us to tell you what personal information we hold about you, to correct it or to delete it, and you may ask us to stop contacting you. To make a request, email ${email}. We may need to confirm your identity before we act, and we may keep information that the law requires us to keep or that we need to complete a transaction you asked for.`
  ),
  paragraph(
    "Depending on where you live, you may have additional rights under your state's privacy laws. We will honor the rights that apply to you, respond within the time the law allows, and never treat you differently for exercising them."
  ),

  heading('h2', "Children's privacy"),
  paragraph(
    'The Site is intended for business owners and is not directed to children under 13. We do not knowingly collect personal information from children. If you believe a child has given us personal information, please contact us and we will delete it.'
  ),

  heading('h2', 'Links to other websites'),
  paragraph(
    "The Site links to websites we do not operate, such as our clients' websites, maps and social networks. This policy does not apply to them, and we are not responsible for their content or their privacy practices. We encourage you to read the privacy policy of every site you visit."
  ),

  heading('h2', 'Visitors from outside the United States'),
  paragraph(
    'We operate the Site from the United States and it is intended for visitors in the United States. If you use the Site from another country, your information will be transferred to, stored and processed in the United States and in other countries where our service providers operate, where data protection laws may differ from those where you live.'
  ),

  heading('h2', 'Changes to this policy'),
  paragraph(
    'We may update this policy from time to time. When we do, we will post the updated version on this page and change the "Last updated" date above. If a change is material, we will give notice on the Site before it takes effect. Your continued use of the Site after a change takes effect means you accept the updated policy.'
  ),

  heading('h2', 'Contact us'),
  paragraph('If you have questions about this policy or about how we handle your information, contact us:'),
  contactLine
);

export const termsOfService: LexicalContent = richText(
  updated,
  paragraph(
    'These Terms of Service (the "Terms") govern your use of braveneworg.com (the "Site"), which is operated by Brave New Org, LLC ("we", "us" or "our"), and your purchase of a website audit through the Site. Please read them carefully.'
  ),

  heading('h2', 'Agreement to these terms'),
  paragraph(
    'By using the Site, submitting a form on it or buying a website audit, you agree to these Terms and to our ',
    link('Privacy Policy', '/privacy'),
    ', which explains how we handle personal information. If you do not agree, do not use the Site.'
  ),
  paragraph(
    'You must be at least 18 years old to use the Site. If you use it on behalf of a business or another organization, you represent that you have the authority to bind that organization to these Terms, and "you" refers to both you and it.'
  ),

  heading('h2', 'Who we are'),
  paragraph(
    'Brave New Org, LLC is a web design and development business based in Wake Forest, North Carolina. We build and maintain websites for local service businesses.'
  ),

  heading('h2', 'Using this website'),
  paragraph(
    'You may use the Site for lawful purposes: to learn about our services, to request a website audit and to contact us. You agree not to:'
  ),
  bulletList(
    ['use the Site in any way that violates a law or regulation;'],
    ['submit information that is false or misleading, or that you do not have the right to share;'],
    [
      "interfere with the Site's operation or security, attempt to gain unauthorized access to it, or get around the measures we use to block spam and abuse;",
    ],
    ['introduce viruses, malware or other harmful code;'],
    ['copy or collect content from the Site by automated means, other than by a public search engine indexing it; or'],
    ["use the Site's forms to send unsolicited or promotional messages."]
  ),
  paragraph('We may suspend or block access to the Site for anyone who violates these Terms.'),

  heading('h2', 'Website audits'),
  bulletList(
    [
      bold('What an audit is. '),
      'A website audit is a recorded video review of the website you name, covering its mobile experience, speed, accessibility and local search visibility, with a list of recommended fixes.',
    ],
    [
      bold('Ordering and payment. '),
      'You request an audit through the Site and pay the fee shown at checkout. Payments are processed by Stripe, and by paying you authorize the charge to your payment method. Your order is confirmed when we receive payment.',
    ],
    [
      bold('Delivery. '),
      'We aim to deliver your audit within 2 business days of receiving payment, to the email address on your request. If we expect a delay, we will tell you.',
    ],
    [
      bold('Your responsibilities. '),
      'You agree to give us accurate information, and you represent that you own the website you ask us to review or have permission to have it reviewed. We review only what is publicly available on the website.',
    ],
    [
      bold('What an audit is not. '),
      'An audit is our professional opinion of the website at the time we review it. It is provided for your information. It is not a guarantee of search rankings, security, legal compliance or business results, and it is not a certification that a website conforms to any accessibility standard or law. Whether and how you act on our recommendations is your decision.',
    ],
    [
      bold('Refunds. '),
      'If we are unable to deliver your audit, we will refund the fee in full. If you ask us to cancel before we have begun work, we will refund the fee in full. Once an audit has been delivered, the fee is non-refundable, except where the law requires otherwise.',
    ],
    [
      bold('Your use of the audit. '),
      'You may use your audit for your own business purposes, including sharing it with the people who work on your website.',
    ]
  ),

  heading('h2', 'Promo codes'),
  paragraph(
    'We offer promo codes at our discretion. A promo code applies only to the audit fee and on the terms stated when it is offered. It has no cash value, cannot be combined with another code, and is limited to one code per audit request. A code may expire, may be limited in the number of times it can be used, and may be changed or withdrawn at any time before it is used. We may refuse a code that was obtained or used in error, by fraud or in violation of these Terms.'
  ),

  heading('h2', 'Website projects and Care Plans'),
  paragraph(
    'The descriptions of our website packages and Care Plans on the Site are general information. They are not an offer and do not create a contract. We begin work on a project or a Care Plan only after you and we have signed a written proposal or agreement that states the scope, the price, the payment schedule and the timeline. That document, and not these Terms, governs the work. If these Terms conflict with it, the signed proposal or agreement controls.'
  ),

  heading('h2', 'Prices'),
  paragraph(
    'Prices on the Site are in US dollars and may change at any time without notice. The price of a website audit is the price shown at checkout when you pay, and a later change does not affect an audit you have already paid for. Prices shown for website packages are starting prices; the price of a project is the price stated in its proposal. We may correct a pricing error on the Site at any time, and if an error affects an order you have paid for, we will contact you and offer a full refund.'
  ),

  heading('h2', 'Intellectual property'),
  paragraph(
    'The Site and everything on it, including its text, design, graphics, logos, videos and code, is owned by Brave New Org, LLC or its licensors and is protected by copyright, trademark and other laws. Our name and logo are our trademarks. The names, logos, websites and screenshots of our clients and of other companies shown on the Site belong to their respective owners.'
  ),
  paragraph(
    "You may view the Site and print or download pages from it for your own informational use. You may not otherwise copy, modify, distribute, republish or create derivative works from its content without our written permission. Ownership of the work we produce for a client is set out in that client's proposal or agreement."
  ),

  heading('h2', 'What you send us'),
  paragraph(
    "You keep ownership of the information and materials you send us through the Site. You give us permission to use them to respond to you and to provide the services you ask for. Please do not send confidential information through the Site's forms. If you send us feedback or suggestions about the Site or our services, we may use them without any obligation to you."
  ),

  heading('h2', 'No professional advice and no guaranteed results'),
  paragraph(
    'The content of the Site, including its articles, is general information. It is not legal, accessibility compliance, financial or other professional advice, and you should not rely on it as such.'
  ),
  paragraph(
    'Statements on the Site about performance, accessibility, search visibility or business outcomes describe our goals and our past work. They are not a promise that you will achieve any particular result, such as a number of calls, leads or sales, a search ranking or a loading time. The only commitments we make about a project are those written in its signed proposal or agreement.'
  ),

  heading('h2', 'Third-party services and links'),
  paragraph(
    "The Site relies on services provided by third parties, such as Stripe for payments and Cloudflare for spam protection, and it links to websites we do not operate, such as our clients' websites and maps. Your use of those services and websites is subject to their own terms and policies. We do not control them and are not responsible for their content, availability or practices."
  ),

  heading('h2', 'Disclaimer of warranties'),
  paragraph(
    bold(
      'The Site and its content are provided "as is" and "as available". To the fullest extent the law permits, Brave New Org, LLC disclaims all warranties, express or implied, including the implied warranties of merchantability, fitness for a particular purpose and non-infringement. We do not warrant that the Site will be uninterrupted, error-free or secure, or that its content is accurate, complete or current.'
    )
  ),

  heading('h2', 'Limitation of liability'),
  paragraph(
    bold(
      'To the fullest extent the law permits, Brave New Org, LLC and its members, employees and contractors will not be liable for any indirect, incidental, special, consequential or punitive damages, or for any loss of profits, revenue, data or goodwill, arising out of or relating to your use of the Site or a website audit, even if we have been advised that such damages are possible. Our total liability for any claim arising out of or relating to the Site or a website audit will not exceed the amount you paid us for the audit that gave rise to the claim or, if you paid us nothing, one hundred US dollars.'
    )
  ),
  paragraph(
    'Some jurisdictions do not allow certain warranties to be excluded or certain damages to be limited, so some of the limits above may not apply to you. In that case they apply to the fullest extent the law permits. Our liability for project and Care Plan work is governed by the signed proposal or agreement for that work.'
  ),

  heading('h2', 'Indemnification'),
  paragraph(
    "You agree to indemnify, defend and hold harmless Brave New Org, LLC and its members, employees and contractors from any claims, damages, losses and expenses, including reasonable attorneys' fees, that arise from your misuse of the Site, your violation of these Terms, or your violation of another person's rights, including by submitting a website or information you were not authorized to submit."
  ),

  heading('h2', 'Governing law and venue'),
  paragraph(
    'These Terms are governed by the laws of the State of North Carolina, without regard to its conflict of laws rules. Before filing a claim, you agree to contact us and to try in good faith to resolve the dispute informally for at least 30 days. Any lawsuit arising out of or relating to these Terms or the Site must be brought in the state or federal courts located in Wake County, North Carolina, and you and we consent to the jurisdiction of those courts.'
  ),

  heading('h2', 'Changes to these terms'),
  paragraph(
    'We may update these Terms from time to time. When we do, we will post the updated version on this page and change the "Last updated" date above. Your continued use of the Site after a change takes effect means you accept the updated Terms. An audit you have already paid for stays subject to the Terms in effect when you paid.'
  ),

  heading('h2', 'General'),
  paragraph(
    'These Terms and our Privacy Policy are the entire agreement between you and us about your use of the Site. If a court finds any part of these Terms unenforceable, the rest remains in effect. Our not enforcing a provision is not a waiver of our right to enforce it later. You may not assign these Terms without our written consent; we may assign them in connection with a merger, sale or other transfer of our business. We may send you notices by email at the address you gave us.'
  ),

  heading('h2', 'Contact us'),
  paragraph('If you have questions about these Terms, contact us:'),
  contactLine
);
