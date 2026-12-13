<!-- This Source Code Form is subject to the terms of the Mozilla Public
   - License, v. 2.0. If a copy of the MPL was not distributed with this
   - file, You can obtain one at https://mozilla.org/MPL/2.0/. -->

# Brave New Org, LLC site

The marketing site and CMS for Brave New Org, LLC: Payload content in MongoDB, media
files in Vercel Blob, served by one Next.js app. This glossary names the
concepts the code and the docs share; it holds no implementation detail.

## Language

### Content and media

**Media document**:
The CMS record for one uploaded image: its alt text, focal point and the
filenames of its original and generated sizes.
_Avoid_: image record, upload, attachment

**Media file**:
One stored image file, either an original or a generated size. A media
document references several media files.
_Avoid_: blob, asset, object

**Blob store**:
The Vercel Blob bucket that holds the media files for one environment.
Each environment has its own.
_Avoid_: bucket, CDN, storage

### The business and what it sells

**Legal name**:
"Brave New Org, LLC", the name the business is written by wherever copy
written here names it. The header's logo and brand alone say "Brave New
Org", and the Owner's own wording is never changed to add it.
_Avoid_: company name, brand name, BNO

**Website Audit**:
The fixed-fee service a visitor asks for with an audit request: the Owner
reviews their website and records a video of what they found. Its fee is the
audit price setting.
_Avoid_: free audit, site review, consultation

**Package**:
One of the three fixed-scope website projects the business sells: Launch
Site, Rebuild and Growth Site. Each has a price setting and is billed by
invoice.
_Avoid_: plan, tier, product, offering

**Care Plan**:
The monthly upkeep a client can take after a package, at one of two tiers,
Essential and Plus, each with a price setting.
_Avoid_: maintenance plan, retainer, subscription

**Town page**:
The page for one town the business serves, with copy and photographs that
are that town's own and no other's.
_Avoid_: location page, landing page, city page

**Case study**:
The story of one client's website: what was wrong, what was built and what
came of it, with a phone screenshot of the result. The Work page lists them.
_Avoid_: portfolio item, project, work sample

### Seed

**Seeded content**:
A document the seed owns: written on every run, matched by its slug, and
mirrored back from the admin so a re-seed never undoes an owner's edit.
Pages, services, towns, case studies, categories and the globals.
_Avoid_: fixtures, defaults, sample data

**Launch copy**:
A document the seed writes once and never touches again. The admin owns it
from its first publish on, so a re-seed can never rewrite or unpublish it.
The repo's copy is a record of how it launched, not a mirror: a draft until
the Owner publishes it on the live site, published from then on. Blog posts.
_Avoid_: seeded post, initial content, placeholder post

**Post**:
One owner-facing article on the blog: a title, an excerpt for the list and
for search results, a publish date, its Author, and its body. Launch copy,
published by the Owner from the admin.
_Avoid_: blog, article, entry, story

**Author**:
The person a Post says wrote it: a name on the Post, printed after "by" on
the line beneath the date, in the list and over the article. The Owner
unless they enter another name. A Post saved before the name existed reads
as the Owner's.
_Avoid_: writer, byline (the line, not the person), user, the photographer
a Media credit names

### Prices

**Price setting**:
One of the six prices the Owner sets in the admin's Pricing screen: the
website audit, the three packages, and the two Care Plan tiers. A whole
number of dollars, starting at the business plan's price.
_Avoid_: starting price, price field, default price

**Price token**:
A price setting's name in double braces, written in copy where the price
belongs. The site shows the current price in its place, so copy never states
one of the six prices as a number.
_Avoid_: placeholder, variable, merge tag, shortcode

### Showing the work

**Phone screenshot**:
A picture of a client's site as it looks on a phone, shown in a phone-shaped
frame. A page's hero can carry one, and every case study has one.
_Avoid_: phone photo, mockup, hero image, device shot

**Desktop screenshot**:
A picture of a client's site as it looks on a desktop, shown in a browser
window. A case study can carry one; the Work page shows it beside the case
study's summary.
_Avoid_: thumbnail, preview, desktop mockup, browser shot

**Live site link**:
The link from a phone or desktop screenshot to the site it pictures. An
outside link that shows the site's address as its text.
_Avoid_: attribution link, website link, visit link, external link

**Case study link**:
The link from a phone or desktop screenshot to the case study about the site
it pictures. It exists only when that case study is published.
_Avoid_: work link, proof link, read-more link

### Links

**Outside link**:
A link to an address on another site. It opens in a new tab, so this site
stays open behind it, and carries the up-right arrow to say so. A link to a
phone number or an email address is not one, and neither is a full address
that names this site.
_Avoid_: external link, outbound link, offsite link

### Backups

**Database backup**:
A restorable copy of the one Payload database the configured connection names,
labelled by that database's name, never by an environment.
_Avoid_: dump, export, snapshot

**Media backup**:
An archive of every media file in one blob store, with a manifest of what it
holds. It is a copy of the store, not of the media documents.
_Avoid_: image backup, blob dump, asset export

**Site backup**:
A database backup and a media backup taken together. Neither alone restores
the site: the documents name the files and the files have no meaning without
the documents.
_Avoid_: full backup, complete backup

**Incomplete media backup**:
A media backup from a run in which at least one media file could not be
fetched. It is kept, marked as incomplete in its name and manifest, and never
counts as a media backup.
_Avoid_: partial backup, failed backup

**Restore rehearsal**:
Restoring a database backup into a local database to prove the backup can be
read. A backup that has never been rehearsed is unverified.
_Avoid_: test restore, dry run

### Leads

**Audit request**:
A lead asking for the Website Audit: a business, its website, and what is
bothering the owner about it. Kept as a record the owner works through in the
admin, whether or not its fee has been paid.
_Avoid_: Audit lead, audit submission, order, free audit

**Contact message**:
A note from a visitor who wants to talk: who they are, how to reach them, and
why they are writing. Delivered to the owner's inbox and kept nowhere else.
_Avoid_: Contact request, inquiry, enquiry, contact submission

**Quote request**:
A lead saying, in the visitor's own words, what they want for their website:
who they are, how to reach them, their existing website if they have one, and
what they want. Anyone may send one, whatever they ask for and whether or not
a package would fit them. Kept as a record the Owner works through in the
admin, and emailed to the Owner. The Owner replies to every one, including
those the Owner declines; the site itself sends the requester nothing.
_Avoid_: quote, estimate request, custom request, inquiry, proposal request

**Quote band**:
The navy band under a list of packages that offers the visitor a package
does not fit three ways to say what they want: the quote form, a call, and
the public email. It has no heading.
_Avoid_: quote section, quote banner, custom band, quote CTA

**Requester**:
The visitor who sent an audit request, a quote request, a contact message, a
code request or a waitlist entry. Not yet a client.
_Avoid_: Sender, lead, user, customer

**Owner**:
The person who runs the business and answers every lead.
_Avoid_: Admin, operator

### Addresses

**Public email**:
The one address the site shows visitors to write to, in the footer, on the
contact page and beside the Request a quote button. Owner-editable in Site
settings. Quote requests are delivered to it too.
_Avoid_: Site email, support email, web email

**Notification address**:
Where a form's messages are delivered. Each form has its own, except the
waitlist, which shares the audit form's, and the quote form, whose
notification address is the public email. None of the others is shown to
visitors. Word that Stripe collected an invoice goes to the public email
too.
_Avoid_: Owner email, admin email, notify email

### Protection

**Verified**:
A form submission Cloudflare Turnstile confirmed came from a person. An
audit request is kept, flagged, when unverified; a quote request, a contact
message, a code request and a waitlist entry are refused.
_Avoid_: Captcha passed, human, legit

**Lead gate**:
The one path every form submission takes before it becomes a lead: the
fields are checked, the honeypot is read, the sender's rate limit is
counted, and Turnstile is asked. The gate either answers the visitor or hands
the lead on, saying whether it is Verified. What an unverified submission
means is the form's policy, not the gate's.
_Avoid_: Spam filter, abuse check, validation pipeline

**Unverified policy**:
A form's decision about a submission that carried no Turnstile token
(JavaScript off): keep it, flagged, or refuse it. The audit form keeps; the
quote form, the contact form, the request-a-code form and the waitlist form
refuse.
_Avoid_: No-JS mode, fallback, captcha bypass

### Analytics

**Consent**:
A visitor's answer to the banner that asks whether Google Analytics may
run: allow or refuse. Nothing is requested from Google before a yes, and the
visitor can change the answer from the footer.
_Avoid_: cookie consent, opt-in, tracking permission

**Key event**:
One of the ten things a visitor does that the site tells Google Analytics
about, by name alone: a press on a phone, email, audit or quote link, a lead
form the site accepted, or a paid audit fee. Sent only after consent.
_Avoid_: conversion, goal, tracking event

### Page layout

**Band**:
One full-width strip of a page, with a ground of its own. A page is a stack
of bands, and the band that holds the page's heading comes first.
_Avoid_: section, row, strip, panel

**Hang**:
The part of a hero's phone screenshot that crosses the bottom edge of its
band and lies over the band below, which makes room beside it.
_Avoid_: overlap, overflow, bleed

**Fold**:
The bottom edge of what a visitor sees before scrolling. On every page but
the home page, the first content after the heading's band starts above it.
_Avoid_: viewport bottom, first screen

### Header

**Hairline**:
The 1px rule in the on-navy outline colour that closes the header.
_Avoid_: Separator, divider, border

**Frosted strip**:
The 1rem band below the hairline through which content scrolling behind the
header shows, blurred and faintly tinted navy.
_Avoid_: Scroll peek, header veil, blur

### Audits

**Paid Audit**:
An Audit Request whose fee has a confirmed payment. There is no other kind
of audit: the owner records the video for a Paid Audit within two business
days and for nothing else. The fee is paid in the browser, in the visit that
sent the request. Until it is paid a request sends no email: no link to pay
to the requester, and nothing to the Owner.
_Avoid_: Purchase, order, booking, confirmed request

**Payment state**:
Where an audit request's fee stands: unpaid, processing (Checkout finished,
the money has not settled) or paid. Only the Stripe webhook moves a request
to paid. A Paid Audit is an audit request whose payment state is paid.
_Avoid_: payment status, standing, checkout status

**Payable**:
Something the site takes a payment for through Stripe: an audit request,
for its fee, or an invoice. It has an **Amount owed**, and at most one
**Checkout** open at a time.
_Avoid_: order, charge, billable, purchase

**Checkout**:
The card form a payable is paid through, drawn on the site by Stripe, and
the Stripe session behind it. It is shut before anything changes what it
would charge, and a payable that is paid or settling is never given one.
_Avoid_: payment form, cart, pay modal, checkout page

**Amount owed**:
What is still to be paid. For an unpaid audit request: the audit price
setting now, less the percent its promo code fixed at submission. For an
unpaid invoice: its total, less the percent of the code it took.
_Avoid_: quote, charge, balance

**Audit capacity**:
How many Paid Audits the Owner will have in hand at once. Set by the Owner;
zero closes audits.
_Avoid_: quota, queue size, availability

**Audit slot**:
One place within the audit capacity, held by a Paid Audit until its audit is
sent or it is won or lost. An unpaid audit request holds none. "Slot" alone
already means a place on a promo ladder.
_Avoid_: seat, opening, spot

**Audits full**:
Every audit slot is held. No audit request is stored and no fee is taken.
_Avoid_: sold out, closed, paused, at capacity

**Waitlist entry**:
An email address, and a phone number if given, left while audits are full.
Kept for the Owner to work through by hand, and emailed to the Owner. The
visitor is sent nothing.
_Avoid_: signup, subscriber, reservation, queue position

### Promo codes

**Promo code**:
A short string of capitals and digits that takes a percent off: off the audit fee, typed by a
requester on the audit form, or off an invoice, typed by the Owner in the
admin or by the client where they pay. Reusable, not tied to a person, and
any active code works on either; the owner switches it on and off. An
invoice takes one code at most: where the Owner has placed one, the client
cannot enter another.
_Avoid_: coupon, voucher, discount code

**Ladder**:
A code's ordered steps, each a number of redemptions at a percent. After the
last step the code stays at that percent. A flat code is a one-step ladder.
_Avoid_: tiers, schedule, decay

**Redemption**:
An audit request or an invoice taking a code: a request when it is stored,
an invoice when the Owner sends it with a code on it or when the client
applies one. It fixes the discount, paid or not, and a code once taken is
never swapped for another. A code's redemptions are counted from the
requests and invoices that hold it, so deleting a request or cancelling an
invoice frees its slot.
_Avoid_: use, claim, application

**Offered code**:
The one active code the site itself hands out through the request-a-code
modal. The owner flags it in the admin; flagging another unflags it.
_Avoid_: default code, public code, site code

**Code request**:
A visitor asking the site for a code: an email address and nothing else.
Emailed to the visitor and to the owner, kept nowhere.
_Avoid_: signup, lead, promo lead

**Coupon**:
The Stripe object that carries a percent onto a Checkout Session. Four exist,
one per percent, made by the site on first use. Stripe's word, never the
site's: a visitor sees a promo code.
_Avoid_: discount, promotion code

### Invoicing

**Client**:
The person or business an estimate or an invoice is addressed to: a name
the Owner types on the document, as it should read under "Bill to", and the
email address the document is sent to. The site keeps no list of clients.
_Avoid_: customer (Stripe's word), account, payer, recipient

**Invoice**:
A bill the Owner sends a client for agreed work: numbered, dated, with line
items and a total the client owes by its due date. It is from the business,
and names the Owner as the person to contact. Always payable, and fixed
once it is sent. It is paid in full or not at all: a deposit is an invoice
of its own. It becomes paid when Stripe collects it or when the Owner
records a payment.
_Avoid_: bill, statement, receipt, true invoice

**Document**:
An **Invoice** or an **Estimate**: what the Owner writes in the admin and
sends a client. The two share a lifecycle and differ in whether money is
owed.
_Avoid_: record, paperwork, billing document

**Lifecycle**:
The statuses a document passes through, and what the Owner may do to it in
each: a draft is sent; a sent document is sent again or cancelled, a sent
invoice takes a payment and a sent estimate gives an invoice; a paid invoice
is closed; a cancelled document is duplicated as a new draft.
_Avoid_: workflow, state machine, status flow

**Invoice number**, **Estimate number**:
What the Owner and the client call a document by: `INV-1001` for an invoice,
`EST-1001` for an estimate, each kind counting up on its own. The site gives
it when the draft is created; it is never changed and never used again, so a
deleted draft leaves a gap. An invoice made from an estimate has a number of
its own and names the estimate it came from.
_Avoid_: reference, ID, order number, document number

**Cancelled**:
A sent invoice or estimate the Owner has withdrawn, because it was wrong or
is no longer wanted. Its page stays and says so, nothing can be paid on it,
and its number is never used again. A sent document is corrected this way
and no other: cancelled, then sent again as a new document with a new
number. A paid invoice cannot be cancelled.
_Avoid_: void, deleted, revised, credited, edited

**Date sent**, **Date due**:
The day the Owner first sent an invoice, which the site stamps and sending
again never moves, and the day its total is owed by: seven days later,
unless the Owner set another day before sending. An estimate has a date sent
and no date due.
_Avoid_: issue date, invoice date, terms, deadline

**Overdue**:
A sent invoice whose date due has passed unpaid. The admin says so and the
invoice page still takes payment. The site sends no reminder and adds
nothing to the total; chasing it is the Owner's.
_Avoid_: late, past due, delinquent, in arrears

**Recorded payment**:
What the Owner enters on an invoice when its money arrived outside Stripe:
the date and how it came, a check, a bank transfer or cash. It makes the
invoice paid, and the invoice page stops asking for payment.
_Avoid_: manual payment, offline payment, mark as paid, part payment

**Receipt**:
The email a client is sent when their invoice becomes paid, whether Stripe
collected it or the Owner recorded it: the invoice number, the amount and
the date. The Owner is told as well only when Stripe collected it, at the
public email.
_Avoid_: confirmation, paid notice, thank-you email

**Estimate**:
What the Owner expects a job to cost, sent to a client before the work is
agreed: line items and a total, each marked as an estimate. Never payable:
nothing is owed on it, it has no due date and it takes no promo code. Fixed
once it is sent. The client reads it in the email or on a page of its own
and says yes to the Owner, not to the site, which records no acceptance. The
Owner then makes one or more invoices from it, a deposit and then the
balance, and the estimate stays as it was sent.
_Avoid_: quote, pro forma, draft invoice, invoice marked as estimate

**Invoice page**:
The page a client reaches from the email, where they read an invoice and
pay it. Only the link the email carries opens it. The invoice number is
shown there for the client to quote, and opens nothing.
_Avoid_: pay page (the audit's), portal, lookup, invoice form

**Preview**:
A draft drawn as the client will see it, for the Owner alone: the invoice
page or the estimate's page, opened by a browser signed in to the admin,
showing the document as it would be sent now. To anyone else a draft has no
page at all.
_Avoid_: draft link, test send, proof

**Line item**:
One row of an invoice: what was done and what it costs. The Owner types the
cost; it is never worked out from time.
_Avoid_: row, entry, charge, task

**Total**:
The sum of the costs of an invoice's or an estimate's line items, before
any promo code. It closes the list of line items. Where an invoice took a
code, the discount and the amount owed follow it.
_Avoid_: subtotal, grand total, sum, balance

**Time spent**:
The hours the Owner records against a line item, to two decimal places. The
Owner's own record of what a fixed-price job took. The client is never shown
it, so no invoice states or implies a rate.
_Avoid_: billable hours, hours worked, rate, hourly
