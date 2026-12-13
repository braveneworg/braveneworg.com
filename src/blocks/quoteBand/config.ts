/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import { BoldFeature, InlineToolbarFeature, lexicalEditor, ParagraphFeature } from '@payloadcms/richtext-lexical';
import type { Block } from 'payload';

/**
 * The quote band (GLOSSARY.md): the navy band under a list of packages, for a
 * visitor a package does not fit. The block holds its sentence and nothing
 * else. The two buttons and the words before the email are fixed, and the
 * phone and the public email come from Site settings when the band is drawn.
 */
export const QuoteBand: Block = {
  slug: 'quoteBand',
  interfaceName: 'QuoteBandBlock',
  labels: { singular: 'Quote band', plural: 'Quote bands' },
  fields: [
    {
      name: 'sentence',
      type: 'richText',
      required: true,
      // One sentence: a paragraph and bold, and the toolbar that sets bold on a selection. No headings, lists or links.
      editor: lexicalEditor({ features: [ParagraphFeature(), BoldFeature(), InlineToolbarFeature()] }),
      admin: {
        description:
          'The sentence that leads the band. Select words to make them bold. The "Request a quote" and "Call" buttons and "or email us at" follow it, with the phone and email from Site settings.',
      },
    },
  ],
};
