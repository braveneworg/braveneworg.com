/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RichTextBlock } from '@/payload-types';
import { paragraphs } from '@/seed/lexical';

// Shared by the styleguide and the spec.
export const richTextExample: RichTextBlock = {
  blockType: 'richText',
  content: paragraphs("If you ever need payments, accounts or a store, we've built harder things than that."),
};
