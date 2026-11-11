import type { RichTextBlock } from '@/payload-types';

export type LexicalContent = RichTextBlock['content'];

// The node shapes are type aliases, not interfaces: the generated content
// type indexes its children by string, and only an alias is assignable to it.

/** The Lexical text-format bit for bold (`NodeFormat.IS_BOLD`). */
const BOLD = 1;

type TextNode = {
  type: 'text';
  text: string;
  detail: 0;
  format: number;
  mode: 'normal';
  style: '';
  version: 1;
};

type LinkNode = {
  type: 'link';
  id: string;
  direction: 'ltr';
  format: '';
  indent: 0;
  version: 3;
  fields: { linkType: 'custom'; url: string; newTab: false };
  children: TextNode[];
};

type InlineNode = LinkNode | TextNode;

type ParagraphNode = {
  type: 'paragraph';
  direction: 'ltr';
  format: '';
  indent: 0;
  version: 1;
  textFormat: 0;
  textStyle: '';
  children: InlineNode[];
};

type HeadingNode = {
  type: 'heading';
  tag: 'h2' | 'h3';
  direction: 'ltr';
  format: '';
  indent: 0;
  version: 1;
  children: TextNode[];
};

type BlockNode = HeadingNode | ParagraphNode;

/** A plain run of text. */
export const text = (value: string): TextNode => ({
  type: 'text',
  text: value,
  detail: 0,
  format: 0,
  mode: 'normal',
  style: '',
  version: 1,
});

/** A bold run of text. */
export const bold = (value: string): TextNode => ({ ...text(value), format: BOLD });

/**
 * A link to a URL (a path on this site or an absolute address), opening in
 * the same tab. Payload's link node carries an id; this one is derived from
 * the link so a re-run of the seed builds the same document.
 */
export const link = (label: string, url: string): LinkNode => ({
  type: 'link',
  id: `${url} ${label}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, ''),
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 3,
  fields: { linkType: 'custom', url, newTab: false },
  children: [text(label)],
});

/** A paragraph of text runs and links; a bare string is a plain run. */
export const paragraph = (...children: (InlineNode | string)[]): ParagraphNode => ({
  type: 'paragraph',
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 1,
  textFormat: 0,
  textStyle: '',
  children: children.map((child) => (typeof child === 'string' ? text(child) : child)),
});

/** A heading with plain text. */
export const heading = (tag: HeadingNode['tag'], value: string): HeadingNode => ({
  type: 'heading',
  tag,
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 1,
  children: [text(value)],
});

/** Block nodes as Lexical editor state, for seeded rich-text fields. */
export const richText = (...blocks: BlockNode[]): LexicalContent => ({
  root: { type: 'root', direction: 'ltr', format: '', indent: 0, version: 1, children: blocks },
});

/** Plain paragraphs as Lexical editor state, for seeded rich-text fields. */
export const paragraphs = (...texts: string[]): LexicalContent => richText(...texts.map((value) => paragraph(value)));
