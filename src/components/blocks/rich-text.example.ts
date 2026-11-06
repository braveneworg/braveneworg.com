import type { RichTextBlock } from '@/payload-types';
import { paragraphs } from '@/seed/lexical';

// Shared by the styleguide and the spec.
export const richTextExample: RichTextBlock = {
  blockType: 'richText',
  content: paragraphs("If you ever need payments, accounts or a store, we've built harder things than that."),
};
