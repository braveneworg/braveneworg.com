/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { FaqBlock } from '@/payload-types';

// Shared by the styleguide and the spec.
export const faqExample: FaqBlock = {
  blockType: 'faq',
  heading: 'Questions',
  items: [
    { question: 'How long does it take?', answer: 'Launch Site: 3 weeks. Rebuild: 4–6 weeks. Growth Site: 6–8 weeks.' },
    {
      question: 'What do I provide?',
      answer: 'Your content, by a date we agree in writing. If it arrives later, the timeline moves.',
    },
    { question: 'Who owns it?', answer: 'You own the site and the domain. We hold hosting only under a Care Plan.' },
    {
      question: 'What if I already have a site?',
      answer:
        "That's what the Rebuild is for: everything in Launch plus content migration, portfolio/case-study pages, booking or payments, redirects, 2 rounds of revisions.",
    },
  ],
};
