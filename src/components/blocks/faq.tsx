/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { ChevronDown } from 'lucide-react';

import type { FaqBlock } from '@/payload-types';

import { Section } from './section';

/** Native `<details>`: keyboard-operable and works with JavaScript off. */
export const Faq = ({ heading, items }: FaqBlock) => (
  <Section heading={heading}>
    <div className="border-line divide-line max-w-3xl divide-y border-y">
      {items.map(({ question, answer }) => (
        <details key={question} className="group py-2">
          <summary className="font-display text-ink focus-visible:outline-accent flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
            {question}
            <ChevronDown aria-hidden="true" size={20} className="shrink-0 transition-transform group-open:rotate-180" />
          </summary>
          <p className="text-muted pb-4 leading-relaxed">{answer}</p>
        </details>
      ))}
    </div>
  </Section>
);
