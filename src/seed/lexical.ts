import type { RichTextBlock } from '@/payload-types';

export type LexicalContent = RichTextBlock['content'];

/** Plain paragraphs as Lexical editor state, for seeded rich-text fields. */
export const paragraphs = (...texts: string[]): LexicalContent => ({
  root: {
    type: 'root',
    direction: 'ltr',
    format: '',
    indent: 0,
    version: 1,
    children: texts.map((text) => ({
      type: 'paragraph',
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
      textFormat: 0,
      textStyle: '',
      children: [{ type: 'text', text, detail: 0, format: 0, mode: 'normal', style: '', version: 1 }],
    })),
  },
});
