/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at https://mozilla.org/MPL/2.0/. */

import type { RichTextBlock } from '@/payload-types';

export type LexicalContent = RichTextBlock['content'];

// The node shapes are type aliases, not interfaces: the generated content
// type indexes its children by string, and only an alias is assignable to it.

/** The Lexical text-format bit for bold (`NodeFormat.IS_BOLD`). */
const BOLD = 1;

/** The Lexical text-format bit for italic (`NodeFormat.IS_ITALIC`). */
const ITALIC = 2;

/** The Lexical text-format bit for inline code (`NodeFormat.IS_CODE`). */
const CODE = 16;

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
  fields: { linkType: 'custom'; url: string };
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

type ListItemNode = {
  type: 'listitem';
  value: number;
  direction: 'ltr';
  format: '';
  indent: 0;
  version: 1;
  children: InlineNode[];
};

type ListNode = {
  type: 'list';
  listType: 'bullet';
  tag: 'ul';
  start: 1;
  direction: 'ltr';
  format: '';
  indent: 0;
  version: 1;
  children: ListItemNode[];
};

type BlockNode = HeadingNode | ListNode | ParagraphNode;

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

/** An italic run of text. */
export const italic = (value: string): TextNode => ({ ...text(value), format: ITALIC });

/** A run of inline code: an element, an attribute, a CSS feature. */
export const code = (value: string): TextNode => ({ ...text(value), format: CODE });

/**
 * A link to a URL (a path on this site or an absolute address). It says
 * nothing of the tab it opens in: the address decides when the link is drawn
 * (`isOutsideLink`), and an outside link opens a new one. Payload's link
 * node carries an id; this one is derived from the link so a re-run of the
 * seed builds the same document.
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
  fields: { linkType: 'custom', url },
  children: [text(label)],
});

/** Inline children, a bare string read as a plain run. */
const inline = (children: (InlineNode | string)[]): InlineNode[] =>
  children.map((child) => (typeof child === 'string' ? text(child) : child));

/** A paragraph of text runs and links; a bare string is a plain run. */
export const paragraph = (...children: (InlineNode | string)[]): ParagraphNode => ({
  type: 'paragraph',
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 1,
  textFormat: 0,
  textStyle: '',
  children: inline(children),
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

/** An unordered list; each item is text runs and links, a bare string a plain run. */
export const bulletList = (...items: (InlineNode | string)[][]): ListNode => ({
  type: 'list',
  listType: 'bullet',
  tag: 'ul',
  start: 1,
  direction: 'ltr',
  format: '',
  indent: 0,
  version: 1,
  children: items.map((children, index) => ({
    type: 'listitem',
    value: index + 1,
    direction: 'ltr',
    format: '',
    indent: 0,
    version: 1,
    children: inline(children),
  })),
});

/** Block nodes as Lexical editor state, for seeded rich-text fields. */
export const richText = (...blocks: BlockNode[]): LexicalContent => ({
  root: { type: 'root', direction: 'ltr', format: '', indent: 0, version: 1, children: blocks },
});

/** Plain paragraphs as Lexical editor state, for seeded rich-text fields. */
export const paragraphs = (...texts: string[]): LexicalContent => richText(...texts.map((value) => paragraph(value)));
