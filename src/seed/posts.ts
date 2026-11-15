import type { RequiredDataFromCollectionSlug } from 'payload';

import { priceToken } from '@/lib/price-tokens';

import { bold, heading, link, paragraph, richText } from './lexical';
import { idsFor, type SeedIds } from './refs';

export type PostSeed = RequiredDataFromCollectionSlug<'posts'>;

const FOR_OWNERS = 'for-owners';

/**
 * Launch copy, not seeded content: the seed writes a post once and never
 * updates it, so the admin owns every article from its first publish on
 * (`CONTEXT.md`, "Launch copy"). The copy below is what the owner approved on
 * 2026-11-11 and published on the live site, unchanged, on 2026-11-15, so a
 * new database starts with it published too. A post the owner has not
 * published yet is written here as a draft, for them to date and publish.
 */
export const buildPosts = ({ categories }: { categories: SeedIds }): PostSeed[] => [
  {
    title: 'Why your website loses customers on a phone',
    slug: 'why-your-website-loses-customers-on-a-phone',
    excerpt:
      'Most of your customers find you on a phone. Five ways a website turns them away before they call, and a ten-second check for each.',
    // Noon UTC so the date reads as the 11th in Wake Forest's time zone.
    publishedAt: '2026-11-11T12:00:00.000Z',
    categories: idsFor(categories, 'categories', [FOR_OWNERS]),
    _status: 'published',
    content: richText(
      paragraph(
        'Most of your customers see your website on a phone, in the few seconds between finding you on Google and deciding whether to call. We test every site we build the way a customer meets it: on a real phone, with wifi off and the phone’s accessibility settings on. Most Triangle business sites were only ever checked on a laptop, and they lose customers in those seconds without anyone noticing.'
      ),
      paragraph('Here are the five ways it happens, and a ten-second check for each.'),

      heading('h2', '1. It takes more than three seconds to load'),
      paragraph(
        'A homeowner with a leaking roof at 9pm taps your listing, watches a blank screen, and taps the next one.'
      ),
      paragraph(
        'You never see the people who left. Every slow second sends more of them to the competitor who answered faster.'
      ),
      paragraph(bold('Check:'), ' turn off wifi, open your site on your phone, and count.'),

      heading('h2', '2. Your phone number isn’t a button'),
      paragraph(
        'A parent booking a cleaning between school runs sees your number, but tapping it does nothing. They would have to memorize it, switch apps and dial.'
      ),
      paragraph('Most won’t. A call that takes three taps is a call you don’t get.'),
      paragraph(bold('Check:'), ' tap the number on your site. If the dialer doesn’t open, it’s just text.'),

      heading('h2', '3. There’s nothing to do above the fold'),
      paragraph(
        'Someone comparing two chiropractors opens your site and sees a logo, a photo and a welcome. There’s no "Call" or "Request a quote" until they scroll.'
      ),
      paragraph('A visit with nothing to tap ends as a look, not a lead.'),
      paragraph(bold('Check:'), ' load your site and don’t scroll. What can you do from that screen?'),

      heading('h2', '4. The form fails or asks for too much'),
      paragraph(
        'Someone wants a quote from your landscaping company and meets ten fields, a dropdown that won’t open on a phone, and no sign that anything was sent.'
      ),
      paragraph('Half-finished forms are the leads you came closest to and never heard about.'),
      paragraph(
        bold('Check:'),
        ' fill in your own form on your phone. See whether the message arrives, and how long it took you.'
      ),

      heading('h2', '5. The text is too small to read without zooming'),
      paragraph(
        'A retiree looking for a CPA pinches to zoom, loses her place and gives up. So does anyone reading in sunlight.'
      ),
      paragraph(
        'Small text turns away older customers, anyone whose eyesight isn’t perfect, and anyone in a hurry. That is often the customer with the most to spend.'
      ),
      paragraph(
        bold('Check:'),
        ' turn on your phone’s larger text setting, then reload your site. Does it still make sense, or does it fall apart?'
      ),

      heading('h2', 'The ten-second version'),
      paragraph(
        'Open your site on your phone, on cellular, and don’t scroll. If it took more than three seconds, you can’t tap the number, and nothing asks you to call, your site is losing customers today.'
      ),

      heading('h2', 'Or let us look'),
      paragraph(
        `If you’d rather have someone else do the checking, we record a ${priceToken('auditPrice')} website audit: a five-minute recorded review of your site covering speed, mobile experience, accessibility and local search, with one clear fix list, within two business days.`
      ),
      paragraph(link('Request a website audit', '/audit'))
    ),
  },
];
